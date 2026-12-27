/* Builds a ready-to-run testbench for a topic. The same one works with all three codes. */
function testbench(t){
  const s=t.sim, mod=[...t.code.b.matchAll(/^module (\w+)/gm)].pop()[1];
  const w=n=>n>1?`[${n-1}:0] `:'', clk=s.seq&&!s.level, bits=s.in.reduce((a,x)=>a+x[1],0);
  const ins=s.in.map(x=>x[0]), ports=[...(clk?['clk']:[]),...(s.rst?['rst']:[]),...ins,...s.out.map(x=>x[0])];
  const fmt=[...ins,...s.out.map(x=>x[0])];
  let o='`timescale 1ns/1ns\nmodule tb;\n';
  if(clk)o+='  reg clk = 0;\n'; if(s.rst)o+='  reg rst = 1;\n';
  s.in.forEach(([k,n])=>o+=`  reg  ${w(n)}${k} = 0;\n`);
  s.out.forEach(([k,n])=>o+=`  wire ${w(n)}${k};\n`);
  if(ins.length)o+='  integer n;\n';
  o+=`\n  ${mod} dut (${ports.map(p=>`.${p}(${p})`).join(', ')});\n\n`;
  if(clk)o+='  always #5 clk = ~clk;\n\n';
  o+='  initial begin\n    $dumpfile("wave.vcd");\n    $dumpvars(0, tb);\n';
  o+=`    $monitor("%0t  ${fmt.map(k=>k+'=%b').join(' ')}", $time, ${fmt.join(', ')});\n`;
  if(s.rst)o+='    #12 rst = 0;\n';
  if(s.ok&&!s.seq){ // legal values only
    const v=[]; for(let x=0;x<1<<Math.min(bits,12)&&v.length<8;x++){let y=x*(bits>7?37:1)%(1<<bits),i={};for(const[k,n]of[...s.in].reverse()){i[k]=y&((1<<n)-1);y>>=n}if(s.ok(i))v.push(i)}
    v.forEach(i=>o+='    '+s.in.map(([k,n])=>`${k} = ${n}'d${i[k]};`).join(' ')+' #10;\n');
    o=o.replace('  integer n;\n','');
  } else if(s.ok){ // s and r never 1 together
    o+=`    for (n = 0; n < 12; n = n + 1) begin\n      ${clk?'@(negedge clk);':'#10;'}\n${ins.includes('en')?'      en = $random;\n':''}      s = $random;\n      r = ~s & $random;\n    end\n`;
  } else if(!ins.length) o+='    #200;\n';
  else if(clk&&ins.includes('we')&&s.warm){ // memory: write every word first, then read them all back
    [1,0].forEach(we=>{o+=`    // ${we?'write':'read back'}\n`;s.warm.forEach(i=>o+=`    @(negedge clk) ${s.in.map(([k,n])=>`${k} = ${n}'d${k=='we'?we:i[k]};`).join(' ')}\n`)});
    o=o.replace('  integer n;\n','');
  } else if(clk) o+=`    for (n = 0; n < 20; n = n + 1) begin\n      @(negedge clk);\n      {${ins.join(', ')}} = $random;\n    end\n`;
  else o+=`    for (n = 0; n < ${bits<=5?1<<bits:20}; n = n + 1) begin\n      {${ins.join(', ')}} = ${bits<=5?'n':'$random'};\n      #10;\n    end\n`;
  return o+'    #20 $finish;\n  end\nendmodule\n';
}
