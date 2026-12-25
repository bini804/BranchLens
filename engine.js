'use strict';
function parse(text) {
  const rows = text.trim().split(/\r?\n/).filter(s=>s.trim()).map((line,i)=>{
    const fields = line.split(',').map(s=>s.trim());
    const values = fields.slice(0,2).map(Number);
    if (fields.length!==3 || !fields[0] || !fields[1] || !['A','B'].includes(fields[2]) ||
        !values.every(v=>Number.isFinite(v)&&v>=0&&v<=100))
      throw Error('Check line '+(i+1)+'. Use two numbers from 0 to 100 and A or B.');
    return {values,label:fields[2]};
  });
  if (rows.length<3 || rows.length>120) throw Error('Use 3–120 readings.');
  return rows;
}

function gini(a,n) {
  return n ? 2*(a/n)*(1-a/n) : 0;
}

// Scan sorted boundaries with a running class count for each feature.
function train(rows,depth=3,min=2) {
  if (!rows.length || !Number.isInteger(min) || min<1 || !Number.isInteger(depth) || depth<0 || depth>5)
    throw Error('Invalid training settings.');
  const n = rows.length, a = rows.filter(r=>r.label==='A').length;
  const leaf = {n,a,label:a*2>=n?'A':'B'};
  if (!depth || n<2*min || !a || a===n) return leaf;
  let best = null, cost = gini(a,n);
  for (let axis=0;axis<2;axis++) {
    const sorted = rows.slice().sort((p,q)=>p.values[axis]-q.values[axis]);
    let leftA = 0;
    for (let i=1;i<n;i++) {
      const p = sorted[i-1], lo=p.values[axis], hi=sorted[i].values[axis];
      if (p.label==='A') leftA++;
      if (i<min || n-i<min || lo===hi) continue;
      const next = (i*gini(leftA,i)+(n-i)*gini(a-leftA,n-i))/n;
      if (next<cost-1e-12) {
        cost = next;
        const midpoint = (lo+hi)/2;
        best = {axis,limit:midpoint<hi?midpoint:lo};
      }
    }
  }
  if (!best) return leaf;
  const left = [], right = [];
  for (const row of rows) (row.values[best.axis]<=best.limit?left:right).push(row);
  return {...leaf,...best,gain:gini(a,n)-cost,left:train(left,depth-1,min),right:train(right,depth-1,min)};
}
function classify(node,values) {
  const steps = [];
  while (node.left) {
    const pass = values[node.axis]<=node.limit;
    steps.push({axis:node.axis,limit:node.limit,pass});
    node = pass?node.left:node.right;
  }
  return {label:node.label,steps,hits:node.label==='A'?node.a:node.n-node.a,total:node.n};
}
function audit(rows,depth,min) {
  const matrix = [[0,0],[0,0]], missed=[];
  rows.forEach((row,i)=>{
    const model = train(rows.filter((_,j)=>j!==i),depth,min);
    const pred = classify(model,row.values).label;
    matrix[Number(row.label==='B')][Number(pred==='B')]++;
    if (pred!==row.label) missed.push(i+1);
  });
  return {matrix,missed,accuracy:1-missed.length/rows.length};
}
if (typeof module!=='undefined') module.exports={parse,train,classify,gini,audit};
