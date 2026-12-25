'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};

const sample = `12,18,A
18,30,A
22,58,A
27,75,A
32,42,A
38,88,A
41,23,A
45,65,A
48,35,A
54,18,A
59,32,A
70,24,A
78,16,A
92,30,A
55,54,B
58,70,B
63,91,B
69,62,B
77,45,B
85,72,B
88,55,B
94,91,B
39,55,B
83,85,B`;
const axisName = ['Heat','Vibration'];
const sx = x=>47+5.8*x, sy = y=>310-2.9*y;
const rule = s=>axisName[s.axis]+(s.pass?' ≤ ':' > ')+Number(s.limit.toPrecision(6));
function draw(state) {
  const regions = [], rules = [];
  function visit(node,lo,hi,steps) {
    if (node.left) {
      const a=lo.slice(), b=hi.slice();
      a[node.axis]=b[node.axis]=node.limit;
      visit(node.left,lo,b,steps.concat(rule({...node,pass:true})));
      visit(node.right,a,hi,steps.concat(rule({...node,pass:false})));
      return;
    }
    rules.push((steps.join(' and ')||'All readings')+' → '+node.label+' ('+node.n+')');
    regions.push('<rect x="'+sx(lo[0])+'" y="'+sy(hi[1])+'" width="'+(sx(hi[0])-sx(lo[0]))+
      '" height="'+(sy(lo[1])-sy(hi[1]))+'" fill="'+(node.label==='A'?'#e4ddff':'#ffe3c9')+'" stroke="#fff" stroke-width="2"/>');
  }
  visit(state.tree,[0,0],[100,100],[]);
  $('rules').innerHTML = rules.map(r=>'<div>'+esc(r)+'</div>').join('');
  $('leaves').textContent = regions.length+' leaves · '+state.rows.length+' samples';
  const ticks = [0,20,40,60,80,100].map(t=>
    '<path d="M'+sx(t)+' 20V310 M47 '+sy(t)+'H627" stroke="#172f52" opacity=".09"/>'+
    '<text x="'+sx(t)+'" y="331">'+t+'</text><text x="25" y="'+(sy(t)+5)+'">'+t+'</text>').join('');
  const marks = state.rows.map(({values:[x,y],label},i)=>
    '<g transform="translate('+sx(x)+' '+sy(y)+')" stroke="#fff" stroke-width="2"><title>Row '+(i+1)+' · '+x+', '+y+' · '+label+'</title>'+
    (label==='A'?'<circle r="7" fill="#6845c7"/>':'<path d="M0 -9L9 0 0 9 -9 0Z" fill="#bb511c"/>')+'</g>').join('');
  $('map').innerHTML = '<svg id="plot" viewBox="0 0 650 365" role="img" aria-label="Heat versus vibration classification map" text-anchor="middle" font-size="14" fill="#384b61">'+
    regions.join('')+ticks+marks+'<text x="337" y="357">Heat</text><text x="47" y="13" text-anchor="start">Vibration</text>'+
    '<g id="probe" stroke="#192337" stroke-width="3"><circle r="12" fill="none"/><path d="M-17 0H17 M0 -17V17"/></g></svg>';
  $('plot').onclick = e=>{
    const pt = $('plot').createSVGPoint();
    pt.x=e.clientX; pt.y=e.clientY;
    const p=pt.matrixTransform($('plot').getScreenCTM().inverse());
    $('x').value=Math.round((p.x-47)/5.8);
    $('y').value=Math.round((310-p.y)/2.9);
    predict(state);
  };
}
function predict(state) {
  const values = [+$('x').value,+$('y').value];
  $('xLabel').textContent=values[0]; $('yLabel').textContent=values[1];
  $('probe').setAttribute('transform','translate('+sx(values[0])+' '+sy(values[1])+')');
  const r=classify(state.tree,values);
  state.probe={values,...r};
  metrics({'Prediction':'Class '+r.label,'Leaf share':percent(r.hits/r.total),'Held-out accuracy':percent(state.evaluation.accuracy)});
  $('path').innerHTML='<h2>Decision path</h2><b>'+esc(r.steps.map(rule).join(' → ')||'No split')+' → Class '+r.label+
    '</b><br><small>'+r.hits+' of '+r.total+' training readings in this leaf belong to '+r.label+'.</small>';
}
function refresh() {
  run(()=>{
    const rows=parse($('data').value),depth=+$('depth').value,min=+$('minimum').value;
    const evaluation=audit(rows,depth,min);
    const state={rows,depth,min,tree:train(rows,depth,min),evaluation};
    draw(state); predict(state);
    $('validation').innerHTML='<p>Each row is scored by a tree trained without it.</p><table><tr><th>Actual</th><th>Predicted A</th><th>Predicted B</th></tr>'+
      evaluation.matrix.map(([a,b],i)=>'<tr><td>'+('AB'[i])+'</td><td>'+a+'</td><td>'+b+'</td></tr>').join('')+
      '</table><p>Missed rows · '+(evaluation.missed.join(', ')||'None')+'</p>';
    return state;
  });
}
$('x').oninput=$('y').oninput=()=>{if(report) predict(report);};
$('depth').onchange=$('minimum').onchange=$('fit').onclick=refresh;
$('data').oninput=()=>{ $('notice').textContent='Train again to apply edited data.'; $('save').disabled=true; };
$('reset').onclick=()=>{ $('data').value=sample; $('depth').value=3; $('minimum').value=2; $('x').value=72; $('y').value=58; refresh(); };
$('reset').click();
