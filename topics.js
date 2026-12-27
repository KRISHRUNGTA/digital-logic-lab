/* Topic data, part 1: arithmetic and data-path circuits.
   sim.in / sim.out list the Verilog ports as [name, width]. f(inputs) returns the outputs.
   Every module in code.s / code.d / code.b has the same name and ports, so one testbench fits all three. */
const LIB = {
ha:`module half_adder(input a, b, output sum, carry);
  xor (sum, a, b);
  and (carry, a, b);
endmodule
`,
fa:`module full_adder(input a, b, cin, output sum, cout);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule
`,
add4:`module full_adder(input a, b, cin, output sum, cout);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);
endmodule

module add4(input [3:0] a, b, input cin, output [3:0] s, output cout);
  wire c1, c2, c3;
  full_adder f0(a[0], b[0], cin, s[0], c1);
  full_adder f1(a[1], b[1], c1,  s[1], c2);
  full_adder f2(a[2], b[2], c2,  s[2], c3);
  full_adder f3(a[3], b[3], c3,  s[3], cout);
endmodule
`,
dec24:`module dec2to4(input en, input [1:0] a, output [3:0] y);
  wire n1, n0;
  not (n1, a[1]);
  not (n0, a[0]);
  and (y[0], en, n1,   n0);
  and (y[1], en, n1,   a[0]);
  and (y[2], en, a[1], n0);
  and (y[3], en, a[1], a[0]);
endmodule
`,
dff:`module dff(input clk, rst, d, output reg q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= d;
endmodule
`,
tff:`module tff(input clk, rst, t, output reg q);
  always @(posedge clk or posedge rst)
    if (rst)    q <= 1'b0;
    else if (t) q <= ~q;
endmodule
`,
jkff:`module jkff(input clk, rst, j, k, output reg q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= (j & ~q) | (~k & q);
endmodule
`,
tffn:`module tff_neg(input clk, rst, output reg q);  // T = 1, falling edge
  always @(negedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= ~q;
endmodule
`};
const bit = (v,i)=>(v>>i)&1;
const TOPICS = [
{id:'half-adder',u:2,t:'Half adder',pg:'81',
k:['Adds **two 1-bit numbers** and gives a sum and a carry.','Hardware: **1 XOR + 1 AND**.','It has **no carry input**, so it only suits the lowest bit of an addition.'],
eq:['Sum = A ⊕ B = A\'B + AB\'','Carry = A · B'],
mem:['Sum is 1 when inputs differ. Carry is 1 only when both are 1.','An output driven inside always must be declared reg. That does not make it a flip-flop.'],
sim:{in:[['a',1],['b',1]],out:[['sum',1],['carry',1]],f:i=>[i.a^i.b,i.a&i.b]},
code:{s:LIB.ha,
d:`module half_adder(input a, b, output sum, carry);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule
`,
b:`module half_adder(input a, b, output reg sum, carry);
  always @(*) begin
    sum   = a ^ b;
    carry = a & b;
  end
endmodule
`},
qa:[['Build a half adder using only 2-input NAND gates. How many do you need?','5. Four NANDs make the XOR. The first of those already gives (AB)\', so one more NAND used as an inverter gives the carry AB.',1],
['sum is declared reg in the behavioral code. Why is there no flip-flop?','reg only means the signal is assigned in a procedural block. Storage appears only when the block is edge-triggered, or when some path leaves the signal unassigned (latch). always @(*) with every path assigned gives plain gates.'],
['Make a half adder from 2:1 muxes.','Use A as select. Sum: I0 = B, I1 = B\'. Carry: I0 = 0, I1 = B. B\' itself is a mux with I0 = 1, I1 = 0, select B, so 3 muxes in total.',1]]},

{id:'full-adder',u:2,t:'Full adder',pg:'82–84',
k:['Adds **three 1-bit inputs**: A, B and the carry from the previous stage.','Can be built from **2 half adders + 1 OR gate**.','It is the building block of every multi-bit adder.'],
eq:['Sum = A ⊕ B ⊕ Cin','Cout = AB + BCin + ACin','Cout = AB + (A ⊕ B)Cin'],
mem:['Sum is 1 for an odd number of 1s: Σm(1,2,4,7).','Cout is the majority of the inputs: Σm(3,5,6,7).'],
sim:{in:[['a',1],['b',1],['cin',1]],out:[['sum',1],['cout',1]],f:i=>{const s=i.a+i.b+i.cin;return[s&1,s>>1]}},
code:{s:LIB.ha+`
module full_adder(input a, b, cin, output sum, cout);
  wire s1, c1, c2;
  half_adder h1(a,  b,   s1,  c1);
  half_adder h2(s1, cin, sum, c2);
  or (cout, c1, c2);
endmodule
`,d:LIB.fa,
b:`module full_adder(input a, b, cin, output reg sum, cout);
  always @(*)
    {cout, sum} = a + b + cin;
endmodule
`},
qa:[['Build a full adder from two half adders. Why is OR enough for the carry?','HA1 adds A and B, HA2 adds that sum and Cin, and Cout = C1 OR C2. C1 and C2 can never both be 1, because C1 = 1 means A = B = 1, so A ⊕ B = 0 and C2 = 0.',1],
['Implement a full adder with a 3:8 decoder.','The decoder gives all minterms. Sum = OR of Y1, Y2, Y4, Y7. Cout = OR of Y3, Y5, Y6, Y7.',1],
['Implement a full adder with 4:1 muxes.','Select lines A, B. Sum inputs: Cin, Cin\', Cin\', Cin. Cout inputs: 0, Cin, Cin, 1. That is two 4:1 muxes and one inverter.',1]]},

{id:'parallel-adder',u:2,t:'4-bit parallel (ripple carry) adder',pg:'84–86',
k:['Adds two n-bit numbers using **n full adders in a chain**.','Each stage waits for the carry from the stage before it, so the carry **ripples**.','Small and simple, but slow for wide numbers.'],
eq:['S = A + B + C0','Sᵢ = Aᵢ ⊕ Bᵢ ⊕ Cᵢ','Worst delay ≈ n × (carry delay of one full adder)'],
mem:['The longest path runs from C0 to the last carry.','Keep cout by using a 5-bit result: {cout, s}.'],
sim:{in:[['a',4],['b',4],['cin',1]],out:[['s',4],['cout',1]],f:i=>{const s=i.a+i.b+i.cin;return[s&15,s>>4]}},
code:{s:LIB.fa+`
module ripple_adder(input [3:0] a, b, input cin, output [3:0] s, output cout);
  wire c1, c2, c3;
  full_adder f0(a[0], b[0], cin, s[0], c1);
  full_adder f1(a[1], b[1], c1,  s[1], c2);
  full_adder f2(a[2], b[2], c2,  s[2], c3);
  full_adder f3(a[3], b[3], c3,  s[3], cout);
endmodule
`,d:`module ripple_adder(input [3:0] a, b, input cin, output [3:0] s, output cout);
  assign {cout, s} = a + b + cin;
endmodule
`,b:`module ripple_adder(input [3:0] a, b, input cin,
                    output reg [3:0] s, output reg cout);
  integer i;
  reg c;
  always @(*) begin
    c = cin;
    for (i = 0; i < 4; i = i + 1) begin
      s[i] = a[i] ^ b[i] ^ c;
      c    = (a[i] & b[i]) | (c & (a[i] ^ b[i]));
    end
    cout = c;
  end
endmodule
`},
qa:[['Which input pattern gives the worst-case delay in a ripple adder?','One where a carry is created at bit 0 and every other stage passes it on. Example: A = 1111, B = 0000 with Cin going 0 to 1.'],
['How do you detect signed overflow?','Overflow = C(n) ⊕ C(n−1): the carry into the sign bit differs from the carry out. It can only happen when both numbers have the same sign.'],
['Does the for loop in the behavioral code take 4 clock cycles?','No. Synthesis unrolls the loop into 4 copies of the logic. It is one combinational circuit.']]},

{id:'half-subtractor',u:2,t:'Half subtractor',pg:'86–87',
k:['Subtracts one bit from another: **A − B**.','Outputs: **difference** and **borrow**.','Hardware: 1 XOR, 1 NOT, 1 AND.'],
eq:['Diff = A ⊕ B','Borrow = A\'B'],
mem:['Difference is the same as the half adder sum. Only the second output changes: AB becomes A\'B.','Borrow is 1 only for 0 − 1.'],
sim:{in:[['a',1],['b',1]],out:[['diff',1],['borrow',1]],f:i=>[i.a^i.b,(1-i.a)&i.b]},
code:{s:`module half_subtractor(input a, b, output diff, borrow);
  wire an;
  not (an, a);
  xor (diff, a, b);
  and (borrow, an, b);
endmodule
`,d:`module half_subtractor(input a, b, output diff, borrow);
  assign diff   = a ^ b;
  assign borrow = ~a & b;
endmodule
`,b:`module half_subtractor(input a, b, output reg diff, borrow);
  always @(*)
    case ({a, b})
      2'b00: {borrow, diff} = 2'b00;
      2'b01: {borrow, diff} = 2'b11;
      2'b10: {borrow, diff} = 2'b01;
      2'b11: {borrow, diff} = 2'b00;
    endcase
endmodule
`},
qa:[['How do you turn a half adder into a half subtractor?','Invert A at the AND gate only. The XOR stays the same.'],
['Minimum 2-input NAND gates for a half subtractor?','5. Four make the XOR. One of the internal nodes is (B·(AB)\')\' = (A\'B)\', so a fifth NAND as inverter gives the borrow.',1]]},

{id:'full-subtractor',u:2,t:'Full subtractor',pg:'87–89',
k:['Computes **A − B − Bin**, where Bin is the borrow taken by the previous stage.','Built from **2 half subtractors + 1 OR gate**.'],
eq:['Diff = A ⊕ B ⊕ Bin','Bout = A\'B + A\'Bin + BBin','Bout = A\'B + (A ⊕ B)\'Bin'],
mem:['Difference equation is identical to the full adder sum.','Borrow = full adder carry with A inverted.'],
sim:{in:[['a',1],['b',1],['bin',1]],out:[['diff',1],['bout',1]],f:i=>{const s=i.a-i.b-i.bin;return[s&1,s<0?1:0]}},
code:{s:`module half_subtractor(input a, b, output diff, borrow);
  wire an;
  not (an, a);
  xor (diff, a, b);
  and (borrow, an, b);
endmodule

module full_subtractor(input a, b, bin, output diff, bout);
  wire d1, b1, b2;
  half_subtractor h1(a,  b,   d1,   b1);
  half_subtractor h2(d1, bin, diff, b2);
  or (bout, b1, b2);
endmodule
`,d:`module full_subtractor(input a, b, bin, output diff, bout);
  assign diff = a ^ b ^ bin;
  assign bout = (~a & b) | (~a & bin) | (b & bin);
endmodule
`,b:`module full_subtractor(input a, b, bin, output reg diff, bout);
  always @(*)
    {bout, diff} = {1'b0, a} - b - bin;
endmodule
`},
qa:[['Convert a full adder into a full subtractor with inverters only.','Invert A going in and invert the sum coming out. The adder carry with A\' is A\'B + BBin + A\'Bin, which is exactly the borrow. The inverted sum (A\' ⊕ B ⊕ Bin)\' equals A ⊕ B ⊕ Bin.'],
['Implement a full subtractor with a 3:8 decoder.','Diff = Σm(1,2,4,7), Bout = Σm(1,2,3,7). OR those decoder outputs.',1]]},

{id:'adder-subtractor',u:2,t:'4-bit adder / subtractor',pg:'89–90',
k:['One circuit that **adds or subtracts**, chosen by mode input M.','Each B bit passes through an **XOR with M**.','**M = 0**: A + B. **M = 1**: A + B\' + 1 = A − B.'],
eq:['A − B = A + (2\'s complement of B) = A + B\' + 1','Adder input = B ⊕ M','C0 = M'],
mem:['XOR acts as a controlled inverter: X ⊕ 0 = X, X ⊕ 1 = X\'.','In subtract mode, cout = 1 means **no borrow** (A ≥ B).'],
sim:{in:[['a',4],['b',4],['m',1]],out:[['s',4],['cout',1]],f:i=>{const s=i.a+(i.m?15-i.b:i.b)+i.m;return[s&15,s>>4]}},
code:{s:LIB.fa+`
module add_sub(input [3:0] a, b, input m, output [3:0] s, output cout);
  wire [3:0] x;
  wire c1, c2, c3;
  xor (x[0], b[0], m);
  xor (x[1], b[1], m);
  xor (x[2], b[2], m);
  xor (x[3], b[3], m);
  full_adder f0(a[0], x[0], m,  s[0], c1);
  full_adder f1(a[1], x[1], c1, s[1], c2);
  full_adder f2(a[2], x[2], c2, s[2], c3);
  full_adder f3(a[3], x[3], c3, s[3], cout);
endmodule
`,d:`module add_sub(input [3:0] a, b, input m, output [3:0] s, output cout);
  wire [3:0] x = b ^ {4{m}};
  assign {cout, s} = a + x + m;
endmodule
`,b:`module add_sub(input [3:0] a, b, input m,
               output reg [3:0] s, output reg cout);
  always @(*)
    if (m) {cout, s} = {1'b0, a} + {1'b0, ~b} + 5'd1;
    else   {cout, s} = a + b;
endmodule
`},
qa:[['Why does hardware use 2\'s complement for subtraction?','The same adder does both jobs, there is only one zero, and the sign bit needs no special handling.'],
['In subtract mode cout = 0. What does that tell you?','A < B for unsigned numbers. The result is negative and appears in 2\'s complement form.'],
['Why write {1\'b0, ~b} and not just ~b in the 5-bit sum?','Operands are extended to 5 bits before ~ is applied, so ~b would also set the 5th bit to 1 and corrupt cout. This is a common Verilog width trap.']]},

{id:'carry-look-ahead',u:2,t:'Carry look-ahead adder',pg:'91–93',
k:['Removes the ripple delay by **computing all carries at once**.','**Generate** Gᵢ: this stage creates a carry. **Propagate** Pᵢ: this stage passes one on.','Every carry depends only on P, G and C0.'],
eq:['Pᵢ = Aᵢ ⊕ Bᵢ ,  Gᵢ = AᵢBᵢ','Sᵢ = Pᵢ ⊕ Cᵢ ,  Cᵢ₊₁ = Gᵢ + PᵢCᵢ','C1 = G0 + P0C0','C2 = G1 + P1G0 + P1P0C0','C3 = G2 + P2G1 + P2P1G0 + P2P1P0C0'],
mem:['Faster than ripple, but needs more gates and gates with many inputs.','Real designs use 4-bit look-ahead groups and combine them.'],
sim:{in:[['a',4],['b',4],['c0',1]],out:[['s',4],['c4',1]],f:i=>{const s=i.a+i.b+i.c0;return[s&15,s>>4]}},
code:{s:`module cla4(input [3:0] a, b, input c0, output [3:0] s, output c4);
  wire [3:0] p, g;
  wire c1, c2, c3;
  wire t0, t1, t2, t3, t4, t5, t6, t7, t8, t9;
  xor xp[3:0](p, a, b);          // array of 4 gates
  and ag[3:0](g, a, b);

  and (t0, p[0], c0);
  or  (c1, g[0], t0);

  and (t1, p[1], g[0]);
  and (t2, p[1], p[0], c0);
  or  (c2, g[1], t1, t2);

  and (t3, p[2], g[1]);
  and (t4, p[2], p[1], g[0]);
  and (t5, p[2], p[1], p[0], c0);
  or  (c3, g[2], t3, t4, t5);

  and (t6, p[3], g[2]);
  and (t7, p[3], p[2], g[1]);
  and (t8, p[3], p[2], p[1], g[0]);
  and (t9, p[3], p[2], p[1], p[0], c0);
  or  (c4, g[3], t6, t7, t8, t9);

  xor xs[3:0](s, p, {c3, c2, c1, c0});
endmodule
`,d:`module cla4(input [3:0] a, b, input c0, output [3:0] s, output c4);
  wire [3:0] p = a ^ b;
  wire [3:0] g = a & b;
  wire c1, c2, c3;
  assign c1 = g[0] | (p[0] & c0);
  assign c2 = g[1] | (p[1] & g[0]) | (p[1] & p[0] & c0);
  assign c3 = g[2] | (p[2] & g[1]) | (p[2] & p[1] & g[0])
            | (p[2] & p[1] & p[0] & c0);
  assign c4 = g[3] | (p[3] & g[2]) | (p[3] & p[2] & g[1])
            | (p[3] & p[2] & p[1] & g[0])
            | (p[3] & p[2] & p[1] & p[0] & c0);
  assign s  = p ^ {c3, c2, c1, c0};
endmodule
`,b:`module cla4(input [3:0] a, b, input c0,
            output reg [3:0] s, output reg c4);
  reg [3:0] p, g;
  reg [4:0] c;
  integer i;
  always @(*) begin
    p = a ^ b;
    g = a & b;
    c[0] = c0;
    for (i = 0; i < 4; i = i + 1)
      c[i+1] = g[i] | (p[i] & c[i]);   // tool may flatten or ripple this
    s  = p ^ c[3:0];
    c4 = c[4];
  end
endmodule
`},
qa:[['Compare ripple carry and carry look-ahead adders.','Ripple: smallest area, delay grows with n. CLA: larger area, delay grows roughly with log n when built in groups.',1],
['Why not build one flat 32-bit look-ahead?','The last carry would need AND/OR gates with 33 inputs. Fan-in and wiring make that slow and big, so designers use hierarchy (group P and G).'],
['Can P be A OR B instead of A XOR B?','For the carry equations, yes, because when A = B = 1 the G term already covers it. For the sum you still need XOR.']]},

{id:'bcd-adder',u:2,t:'BCD (decimal) adder',pg:'93–95',
k:['Adds two **decimal digits (0 to 9)** and gives a decimal digit plus carry.','If the binary sum is **above 9**, add **6 (0110)** to correct it.','Hardware: 4-bit adder + detect logic + second 4-bit adder.'],
eq:['Correct when: Y = Cout + S3S2 + S3S1','Final sum = binary sum + 0110 when Y = 1'],
mem:['Add 6 because 4 bits have 16 codes but BCD uses only 10. The other 6 must be skipped.','Largest case: 9 + 9 + 1 = 19.'],
sim:{in:[['a',4],['b',4],['cin',1]],out:[['s',4],['cout',1]],ok:i=>i.a<10&&i.b<10,okt:'BCD digits must be 0 to 9',f:i=>{const s=i.a+i.b+i.cin;return[s%10,s>9?1:0]}},
code:{s:LIB.add4+`
module bcd_adder(input [3:0] a, b, input cin, output [3:0] s, output cout);
  wire [3:0] z;
  wire k, t1, t2, unused;
  add4 first(a, b, cin, z, k);
  and (t1, z[3], z[2]);
  and (t2, z[3], z[1]);
  or  (cout, k, t1, t2);                     // sum > 9 ?
  add4 fix(z, {1'b0, cout, cout, 1'b0}, 1'b0, s, unused);
endmodule
`,d:`module bcd_adder(input [3:0] a, b, input cin, output [3:0] s, output cout);
  wire [4:0] z = a + b + cin;
  assign cout = z[4] | (z[3] & z[2]) | (z[3] & z[1]);
  assign s    = z[3:0] + (cout ? 4'd6 : 4'd0);
endmodule
`,b:`module bcd_adder(input [3:0] a, b, input cin,
                 output reg [3:0] s, output reg cout);
  reg [4:0] z;
  always @(*) begin
    z = a + b + cin;
    if (z > 9) begin
      z    = z + 5'd6;
      cout = 1'b1;
    end else
      cout = 1'b0;
    s = z[3:0];
  end
endmodule
`},
qa:[['Why add 6 and not 10 in BCD correction?','Subtracting 10 from a 4-bit result is the same as adding 6, because −10 mod 16 = 6. The carry goes to the next decimal digit.'],
['How would you make a 4-digit BCD adder?','Chain four of these blocks, connecting cout of each digit to cin of the next.']]},

{id:'incrementer',u:2,t:'Binary incrementer and decrementer',pg:'95–96',
k:['**Incrementer**: A + 1, using a chain of **half adders** (cheaper than full adders).','**Decrementer**: A − 1 = A + 1111 in 4 bits.'],
eq:['S0 = A0\'','Sᵢ = Aᵢ ⊕ (all lower bits ANDed)','A − 1 = A + 1111 (carry ignored)'],
mem:['Bit i toggles only when every lower bit is 1. The synchronous counter uses the same idea.'],
sim:{in:[['a',4]],out:[['s',4],['cout',1]],f:i=>[(i.a+1)&15,i.a==15?1:0]},
code:{s:LIB.ha+`
module incrementer(input [3:0] a, output [3:0] s, output cout);
  wire c1, c2, c3;
  half_adder h0(a[0], 1'b1, s[0], c1);
  half_adder h1(a[1], c1,   s[1], c2);
  half_adder h2(a[2], c2,   s[2], c3);
  half_adder h3(a[3], c3,   s[3], cout);
endmodule
`,d:`module incrementer(input [3:0] a, output [3:0] s, output cout);
  assign s[0] = ~a[0];
  assign s[1] = a[1] ^ a[0];
  assign s[2] = a[2] ^ (&a[1:0]);
  assign s[3] = a[3] ^ (&a[2:0]);
  assign cout = &a;
endmodule
`,b:`module incrementer(input [3:0] a, output reg [3:0] s, output reg cout);
  always @(*)
    {cout, s} = a + 5'd1;
endmodule
`},
qa:[['Why are half adders enough for A + 1?','Each stage adds only two things: its own bit and the incoming carry. The second operand is 0 everywhere except bit 0.'],
['What does &a mean in Verilog?','It is a reduction AND: all bits of a ANDed into one bit. Here it is 1 only for 1111.']]},

{id:'multiplier',u:2,t:'Binary multiplier',pg:'96–97',
k:['Works like pen-and-paper multiplication: **AND gates make partial products**, adders sum them.','2×2 needs **4 ANDs + 2 half adders**.','4×3 (in your notes) needs 12 ANDs and two 4-bit adders.'],
eq:['P0 = A0B0','P1 = A1B0 ⊕ A0B1','n-bit × m-bit → (n + m)-bit product','AND gates = n × m'],
mem:['The product needs n + m bits. 3 × 3 = 9 = 1001 uses all four.','Shifting left by 1 is multiplying by 2, which costs only wires.'],
sim:{in:[['a',2],['b',2]],out:[['p',4]],f:i=>[i.a*i.b]},
code:{s:LIB.ha+`
module mult2x2(input [1:0] a, b, output [3:0] p);
  wire t1, t2, t3, c1;
  and (p[0], a[0], b[0]);
  and (t1,   a[1], b[0]);
  and (t2,   a[0], b[1]);
  and (t3,   a[1], b[1]);
  half_adder h1(t1, t2, p[1], c1);
  half_adder h2(t3, c1, p[2], p[3]);
endmodule
`,d:`module mult2x2(input [1:0] a, b, output [3:0] p);
  wire [3:0] pp0 = b[0] ? {2'b00, a}       : 4'd0;
  wire [3:0] pp1 = b[1] ? {1'b0, a, 1'b0}  : 4'd0;
  assign p = pp0 + pp1;
endmodule
`,b:`module mult2x2(input [1:0] a, b, output reg [3:0] p);
  always @(*)
    p = a * b;
endmodule
`},
qa:[['Multiply by 7 without a multiplier.','(x << 3) − x: one shift, which is free wiring, and one subtractor.'],
['How do fast multipliers reduce delay?','They reduce the partial products with carry-save adders in a tree (Wallace or Dadda) and use one fast adder at the end. Booth encoding cuts the number of partial products.']]},

{id:'comparator',u:2,t:'Magnitude comparator',pg:'98–99',
k:['Compares two numbers and gives **A = B, A > B, A < B**.','Compare from the **most significant bit** down. The first difference decides.'],
eq:['(A = B) = (A1 ⊙ B1)(A0 ⊙ B0)','(A > B) = A1B1\' + (A1 ⊙ B1)A0B0\'','(A < B) = A1\'B1 + (A1 ⊙ B1)A0\'B0'],
mem:['Exactly one output is 1 at any time.','XNOR (⊙) is the 1-bit equality checker.','For n bits, A > B is true in (2²ⁿ − 2ⁿ)/2 rows of the truth table.'],
sim:{in:[['a',2],['b',2]],out:[['eq',1],['gt',1],['lt',1]],f:i=>[+(i.a==i.b),+(i.a>i.b),+(i.a<i.b)]},
code:{s:`module comparator2(input [1:0] a, b, output eq, gt, lt);
  wire x1, x0, na1, na0, nb1, nb0, g1, g0, l1, l0;
  xnor (x1, a[1], b[1]);
  xnor (x0, a[0], b[0]);
  not (na1, a[1]);
  not (na0, a[0]);
  not (nb1, b[1]);
  not (nb0, b[0]);
  and (eq, x1, x0);
  and (g1, a[1], nb1);
  and (g0, x1, a[0], nb0);
  or  (gt, g1, g0);
  and (l1, na1, b[1]);
  and (l0, x1, na0, b[0]);
  or  (lt, l1, l0);
endmodule
`,d:`module comparator2(input [1:0] a, b, output eq, gt, lt);
  assign eq = (a == b);
  assign gt = (a >  b);
  assign lt = ~(eq | gt);
endmodule
`,b:`module comparator2(input [1:0] a, b, output reg eq, gt, lt);
  always @(*) begin
    eq = 1'b0; gt = 1'b0; lt = 1'b0;   // defaults: no latch
    if (a == b)     eq = 1'b1;
    else if (a > b) gt = 1'b1;
    else            lt = 1'b1;
  end
endmodule
`},
qa:[['For a 2-bit comparator, in how many input combinations is A > B?','6 of 16. A = B in 4 rows, and the remaining 12 split equally.'],
['What happens if you compare signed numbers with a plain > in Verilog?','Vectors are unsigned by default, so 1111 (−1) looks bigger than 0001. Declare both operands as signed or use $signed().'],
['Difference between == and ===?','== gives x if any bit is x or z. === compares x and z literally and always gives 0 or 1. === is for testbenches and is not synthesizable in general.',1]]},

{id:'decoder',u:2,t:'Decoder (2:4 and 3:8)',pg:'100–107',
k:['Takes an **n-bit code** and turns ON exactly **one of 2ⁿ outputs**.','Each output is one **minterm**, so decoder + OR gate can make any function.','**Enable** is used to join small decoders into bigger ones.'],
eq:['Yᵢ = EN · mᵢ','Y0 = EN·A2\'A1\'A0\' … Y7 = EN·A2A1A0','4:16 = two 3:8, or five 2:4','5:32 = four 3:8 + one 2:4'],
mem:['Active-high outputs: use OR for Σm. Active-low outputs: use NAND.','For ΠM with active-high outputs: use NOR.'],
sim:{in:[['en',1],['a',3]],out:[['y',8]],f:i=>[i.en?1<<i.a:0]},
code:{s:LIB.dec24+`
module dec3to8(input en, input [2:0] a, output [7:0] y);
  wire n2, e0, e1;
  not (n2, a[2]);
  and (e0, en, n2);         // lower half
  and (e1, en, a[2]);       // upper half
  dec2to4 d0(e0, a[1:0], y[3:0]);
  dec2to4 d1(e1, a[1:0], y[7:4]);
endmodule
`,d:`module dec3to8(input en, input [2:0] a, output [7:0] y);
  assign y = en ? (8'b1 << a) : 8'b0;
endmodule
`,b:`module dec3to8(input en, input [2:0] a, output reg [7:0] y);
  always @(*) begin
    y = 8'b0;
    if (en)
      case (a)
        3'd0: y[0] = 1'b1;
        3'd1: y[1] = 1'b1;
        3'd2: y[2] = 1'b1;
        3'd3: y[3] = 1'b1;
        3'd4: y[4] = 1'b1;
        3'd5: y[5] = 1'b1;
        3'd6: y[6] = 1'b1;
        3'd7: y[7] = 1'b1;
      endcase
  end
endmodule
`},
qa:[['Design a 4:16 decoder using 3:8 decoders.','Two 3:8 decoders share the lower 3 bits. The top bit drives one enable directly and the other through an inverter.',1],
['How do you use a decoder as a demultiplexer?','Feed the data into the enable pin and the select lines into the code inputs. The selected output follows the data.'],
['Where are decoders used in a processor?','Register file write select, memory address decoding and instruction opcode decoding.']]},

{id:'seven-segment',u:2,t:'BCD to 7-segment decoder',pg:'107–108',
k:['Turns a BCD digit into the **seven segments a to g** of a display.','**Common cathode**: segment lights with 1. **Common anode**: segment lights with 0.','Codes 10 to 15 never occur, so they are **don\'t cares**.'],
eq:['a = B3 + B1 + B2B0 + B2\'B0\'','b = B2\' + B1\'B0\' + B1B0','c = B2 + B1\' + B0','d = B3 + B2\'B0\' + B2\'B1 + B1B0\' + B2B1\'B0','e = B2\'B0\' + B1B0\'','f = B3 + B1\'B0\' + B2B1\' + B2B0\'','g = B3 + B2B1\' + B2\'B1 + B1B0\''],
mem:['Common anode = the same table inverted.','Your notes leave b to g blank. They are filled in here and checked for digits 0 to 9.'],
sim:{in:[['b',4]],out:[['seg',7]],ok:i=>i.b<10,okt:'only 0 to 9 are valid',seg:1,f:i=>[[126,48,109,121,51,91,95,112,127,123][i.b]??0]},
code:{s:`module bcd7seg(input [3:0] b, output [6:0] seg);   // seg = {a,b,c,d,e,f,g}
  wire n2, n1, n0, p, q, r, s, t, u, v, w;
  not (n2, b[2]);
  not (n1, b[1]);
  not (n0, b[0]);
  and (p, b[2], b[0]);
  and (q, n2, n0);
  and (r, n1, n0);
  and (s, b[1], b[0]);
  and (t, n2, b[1]);
  and (u, b[1], n0);
  and (v, b[2], n1, b[0]);
  and (w, b[2], n1);
  wire x;
  and (x, b[2], n0);
  or (seg[6], b[3], b[1], p, q);
  or (seg[5], n2, r, s);
  or (seg[4], b[2], n1, b[0]);
  or (seg[3], b[3], q, t, u, v);
  or (seg[2], q, u);
  or (seg[1], b[3], r, w, x);
  or (seg[0], b[3], w, t, u);
endmodule
`,d:`module bcd7seg(input [3:0] b, output [6:0] seg);   // seg = {a,b,c,d,e,f,g}
  assign seg[6] = b[3] | b[1] | (b[2] & b[0]) | (~b[2] & ~b[0]);
  assign seg[5] = ~b[2] | (~b[1] & ~b[0]) | (b[1] & b[0]);
  assign seg[4] = b[2] | ~b[1] | b[0];
  assign seg[3] = b[3] | (~b[2] & ~b[0]) | (~b[2] & b[1])
                | (b[1] & ~b[0]) | (b[2] & ~b[1] & b[0]);
  assign seg[2] = (~b[2] & ~b[0]) | (b[1] & ~b[0]);
  assign seg[1] = b[3] | (~b[1] & ~b[0]) | (b[2] & ~b[1]) | (b[2] & ~b[0]);
  assign seg[0] = b[3] | (b[2] & ~b[1]) | (~b[2] & b[1]) | (b[1] & ~b[0]);
endmodule
`,b:`module bcd7seg(input [3:0] b, output reg [6:0] seg);
  always @(*)
    case (b)               //  abcdefg
      4'd0: seg = 7'b1111110;
      4'd1: seg = 7'b0110000;
      4'd2: seg = 7'b1101101;
      4'd3: seg = 7'b1111001;
      4'd4: seg = 7'b0110011;
      4'd5: seg = 7'b1011011;
      4'd6: seg = 7'b1011111;
      4'd7: seg = 7'b1110000;
      4'd8: seg = 7'b1111111;
      4'd9: seg = 7'b1111011;
      default: seg = 7'b0000000;
    endcase
endmodule
`},
qa:[['What happens if you remove the default from this case?','For codes 10 to 15 seg is not assigned, so it must hold its old value. Synthesis then infers latches.'],
['How do you drive 4 digits without 28 wires?','Multiplexing. Share the 7 segment lines, enable one digit at a time and scan fast (above about 60 Hz per digit) so the eye sees all of them lit.']]},

{id:'encoder',u:2,t:'Encoder (8:3)',pg:'109–110',
k:['The reverse of a decoder: **2ⁿ inputs → n-bit code**.','Assumes **only one input is 1** at a time.','8:3 is also called the octal-to-binary encoder.'],
eq:['Y2 = D4 + D5 + D6 + D7','Y1 = D2 + D3 + D6 + D7','Y0 = D1 + D3 + D5 + D7'],
mem:['Two problems: two active inputs give a wrong code, and all-zero looks the same as D0.','The priority encoder fixes both.'],
sim:{in:[['d',8]],out:[['y',3]],ok:i=>i.d&&!(i.d&(i.d-1)),okt:'exactly one input should be 1',f:i=>{let y=0;for(let n=0;n<8;n++)if(bit(i.d,n))y|=n;return[y]},init:{d:8}},
tt:{h:['Active input','Y2 Y1 Y0'],r:[['D0','0 0 0'],['D1','0 0 1'],['D2','0 1 0'],['D3','0 1 1'],['D4','1 0 0'],['D5','1 0 1'],['D6','1 1 0'],['D7','1 1 1']]},
code:{s:`module enc8to3(input [7:0] d, output [2:0] y);
  or (y[2], d[4], d[5], d[6], d[7]);
  or (y[1], d[2], d[3], d[6], d[7]);
  or (y[0], d[1], d[3], d[5], d[7]);
endmodule
`,d:`module enc8to3(input [7:0] d, output [2:0] y);
  assign y[2] = |d[7:4];
  assign y[1] = d[2] | d[3] | d[6] | d[7];
  assign y[0] = d[1] | d[3] | d[5] | d[7];
endmodule
`,b:`module enc8to3(input [7:0] d, output reg [2:0] y);
  always @(*)
    case (d)
      8'b0000_0001: y = 3'd0;
      8'b0000_0010: y = 3'd1;
      8'b0000_0100: y = 3'd2;
      8'b0000_1000: y = 3'd3;
      8'b0001_0000: y = 3'd4;
      8'b0010_0000: y = 3'd5;
      8'b0100_0000: y = 3'd6;
      8'b1000_0000: y = 3'd7;
      default:      y = 3'd0;
    endcase
endmodule
`},
qa:[['D3 and D5 are both 1 in a simple 8:3 encoder. What comes out?','011 OR 101 = 111, which points to D7. The output is wrong.'],
['Why is D0 not used in any output equation?','Its code is 000, so it never turns an output ON. That is also why "D0 active" and "nothing active" look the same.']]},

{id:'priority-encoder',u:2,t:'Priority encoder (4:2)',pg:'110–112',
k:['If several inputs are 1, the **highest-numbered one wins**.','**V (valid)** is 1 when at least one input is 1.','Used for interrupt handling and fixed-priority arbitration.'],
eq:['Y1 = D2 + D3','Y0 = D3 + D1D2\'','V = D0 + D1 + D2 + D3'],
mem:['When V = 0, ignore Y.','An if / else-if chain describes priority naturally.'],
sim:{in:[['d',4]],out:[['y',2],['v',1]],f:i=>[i.d>7?3:i.d>3?2:i.d>1?1:0,+!!i.d],init:{d:6}},
tt:{h:['D3 D2 D1 D0','Y1 Y0','V'],r:[['0 0 0 0','x x','0'],['0 0 0 1','0 0','1'],['0 0 1 x','0 1','1'],['0 1 x x','1 0','1'],['1 x x x','1 1','1']]},
code:{s:`module prio_enc(input [3:0] d, output [1:0] y, output v);
  wire n2, t;
  not (n2, d[2]);
  and (t, d[1], n2);
  or  (y[1], d[3], d[2]);
  or  (y[0], d[3], t);
  or  (v, d[3], d[2], d[1], d[0]);
endmodule
`,d:`module prio_enc(input [3:0] d, output [1:0] y, output v);
  assign y = d[3] ? 2'd3 :
             d[2] ? 2'd2 :
             d[1] ? 2'd1 : 2'd0;
  assign v = |d;
endmodule
`,b:`module prio_enc(input [3:0] d, output reg [1:0] y, output reg v);
  always @(*) begin
    v = 1'b1;
    casez (d)
      4'b1???: y = 2'd3;
      4'b01??: y = 2'd2;
      4'b001?: y = 2'd1;
      4'b0001: y = 2'd0;
      default: begin y = 2'd0; v = 1'b0; end
    endcase
  end
endmodule
`},
qa:[['Design a 4:2 priority encoder using 2:1 muxes.','Chain them: Y = D3 ? 3 : (D2 ? 2 : (D1 ? 1 : 0)). Each ?: is a 2-bit 2:1 mux, with D3 closest to the output.',1],
['Difference between casez and casex?','casez treats z and ? as don\'t care. casex also treats x as don\'t care, so an unknown signal can wrongly match a branch and hide a bug. Prefer casez.'],
['if-else versus case: what hardware do you get?','if-else gives priority logic (a chain of muxes). A full case with distinct values gives a parallel mux with more even delays.']]},

{id:'mux',u:2,t:'Multiplexer (4:1)',pg:'112–121',
k:['**Data selector**: picks one of 2ⁿ inputs using **n select lines**.','A **universal block**: any logic function can be built from muxes.','Big muxes are built as a **tree of small ones**.'],
eq:['Y = S1\'S0\'D0 + S1\'S0D1 + S1S0\'D2 + S1S0D3','2ⁿ:1 mux needs 2ⁿ − 1 two-input muxes','n-variable function → 2ⁿ⁻¹:1 mux + maybe one inverter'],
mem:['For an n-variable function: use n−1 variables as select, and feed 0, 1, X or X\' to the inputs.','16:1 = two 8:1 + one 2:1. 32:1 = four 8:1 + one 4:1.'],
sim:{in:[['d',4],['s',2]],out:[['y',1]],f:i=>[bit(i.d,i.s)],init:{d:10,s:1}},
tt:{h:['S1','S0','Y'],r:[['0','0','D0'],['0','1','D1'],['1','0','D2'],['1','1','D3']]},
code:{s:`module mux2(input a, b, s, output y);
  wire ns, t0, t1;
  not (ns, s);
  and (t0, a, ns);
  and (t1, b, s);
  or  (y, t0, t1);
endmodule

module mux4(input [3:0] d, input [1:0] s, output y);
  wire lo, hi;
  mux2 m0(d[0], d[1], s[0], lo);
  mux2 m1(d[2], d[3], s[0], hi);
  mux2 m2(lo,   hi,   s[1], y);
endmodule
`,d:`module mux4(input [3:0] d, input [1:0] s, output y);
  assign y = s[1] ? (s[0] ? d[3] : d[2])
                  : (s[0] ? d[1] : d[0]);
endmodule
`,b:`module mux4(input [3:0] d, input [1:0] s, output reg y);
  always @(*)
    case (s)
      2'b00: y = d[0];
      2'b01: y = d[1];
      2'b10: y = d[2];
      2'b11: y = d[3];
    endcase
endmodule
`},
qa:[['Make NOT, AND, OR and XOR from 2:1 muxes.','Select = A. NOT: I0 = 1, I1 = 0. AND: I0 = 0, I1 = B. OR: I0 = B, I1 = 1. XOR: I0 = B, I1 = B\' (one more mux for B\').',1],
['Design a 10:1 mux using three 4:1 muxes.','Muxes 1 and 2 cover D0 to D7. Mux 3 takes mux 1, mux 2, D8 and D9, with select 00, 01, 10, 11. That gives 4 + 4 + 2 = 10 inputs. The select code for D8 and D9 needs a small mapping.',1],
['Implement F(A,B,C) = Σm(1,3,5,6) with a 4:1 mux.','Select = A, B. Inputs: D0 = C, D1 = C, D2 = C, D3 = C\'.',1]]},

{id:'demux',u:2,t:'Demultiplexer (1:4)',pg:'120–121',
k:['**Data distributor**: sends one input to **one of 2ⁿ outputs**.','Same hardware as a decoder, with **data on the enable pin**.'],
eq:['Y0 = D·S1\'S0\'','Y1 = D·S1\'S0','Y2 = D·S1S0\'','Y3 = D·S1S0'],
mem:['Mux: many to one. Demux: one to many.','Outputs that are not selected stay at 0.'],
sim:{in:[['din',1],['s',2]],out:[['y',4]],f:i=>[i.din<<i.s],init:{din:1,s:2}},
code:{s:`module demux4(input din, input [1:0] s, output [3:0] y);
  wire n1, n0;
  not (n1, s[1]);
  not (n0, s[0]);
  and (y[0], din, n1,   n0);
  and (y[1], din, n1,   s[0]);
  and (y[2], din, s[1], n0);
  and (y[3], din, s[1], s[0]);
endmodule
`,d:`module demux4(input din, input [1:0] s, output [3:0] y);
  assign y = {3'b000, din} << s;
endmodule
`,b:`module demux4(input din, input [1:0] s, output reg [3:0] y);
  always @(*) begin
    y    = 4'b0000;
    y[s] = din;
  end
endmodule
`},
qa:[['Can a demux implement a Boolean function?','Yes. Tie the data input to 1 and it becomes a decoder. Then OR the needed minterm outputs.'],
['What goes wrong if you delete the line y = 4\'b0000 in the behavioral code?','Only y[s] is assigned, so the other three bits must remember old values. That infers latches.']]}
];
/* Topic data, part 2: sequential circuits, counters, memory, codes.
   seq topics: next(inputs, state) returns the new state, f(inputs, state) returns the outputs.
   level: true means a latch (no clock). edge says which clock edge changes the output. */
const jk = (j,k,q)=> (j&(1-q))|((1-k)&q);
const sr = (i,q)=> i.s&&i.r?'x':i.s?1:i.r?0:q;
const nq = q=> q==='x'?'x':1-q;
TOPICS.push(
{id:'sr-latch',u:3,t:'SR latch and gated SR latch',pg:'122–124',
k:['The **simplest 1-bit memory**: two cross-coupled gates.','**S sets** Q to 1, **R resets** Q to 0, S = R = 0 **holds**.','The gated version listens to S and R only while **EN = 1**.'],
eq:['Q(next) = S + R\'Q','Condition: S·R = 0'],
mem:['NOR latch: active-high inputs, 11 is forbidden. NAND latch: active-low inputs, 00 is forbidden.','With S = R = 1 both outputs become equal, and the final state after release is unpredictable.'],
sim:{seq:1,level:1,in:[['en',1],['s',1],['r',1]],out:[['q',1],['qn',1]],ok:i=>!(i.s&&i.r),okt:'S = R = 1 is not allowed',init:{en:1,s:0,r:1},s0:0,next:(i,q)=>i.en?sr(i,q):q,f:(i,q)=>[q,nq(q)]},
tt:{h:['EN','S','R','Q(next)','State'],r:[['0','x','x','Q','Hold'],['1','0','0','Q','Hold'],['1','0','1','0','Reset'],['1','1','0','1','Set'],['1','1','1','?','Not allowed']]},
code:{s:`module gated_sr(input en, s, r, output q, qn);
  wire sn, rn;
  nand (sn, s, en);
  nand (rn, r, en);
  nand (q,  sn, qn);      // cross-coupled pair
  nand (qn, rn, q);
endmodule
`,d:`module gated_sr(input en, s, r, output q, qn);
  assign q  = en ? (s | (~r & q)) : q;   // feedback = memory
  assign qn = ~q;
endmodule
`,b:`module gated_sr(input en, s, r, output reg q, output qn);
  always @(*)
    if (en)
      case ({s, r})
        2'b01: q = 1'b0;
        2'b10: q = 1'b1;
        2'b11: q = 1'bx;
        default: ;          // 00: hold, so a latch is inferred
      endcase
  assign qn = ~q;
endmodule
`},
qa:[['Why is S = R = 1 not allowed in a NOR SR latch?','Both outputs are forced to 0, so Q and Q\' are no longer complements. If both inputs drop together, the two gates race and the final state depends on tiny delay differences.',1],
['Name a practical use of an SR latch.','Switch debouncing. The first contact sets the latch, and later bounces change nothing.']]},

{id:'d-latch',u:3,t:'D latch',pg:'125–126',
k:['An SR latch with **S = D and R = D\'**, so the forbidden state cannot occur.','**EN = 1**: transparent, Q follows D. **EN = 0**: holds.','It is **level-sensitive**. A flip-flop is edge-sensitive.'],
eq:['Q(next) = EN·D + EN\'·Q'],
mem:['A 2:1 mux with its output fed back to one input is a D latch.','In RTL, an unwanted latch usually comes from an incomplete if or case.'],
sim:{seq:1,level:1,in:[['en',1],['d',1]],out:[['q',1],['qn',1]],init:{en:1,d:0},s0:0,next:(i,q)=>i.en?i.d:q,f:(i,q)=>[q,1-q]},
tt:{h:['EN','D','Q(next)','State'],r:[['0','x','Q','Hold'],['1','0','0','Reset'],['1','1','1','Set']]},
code:{s:`module d_latch(input en, d, output q, qn);
  wire dn, sn, rn;
  not  (dn, d);
  nand (sn, d,  en);
  nand (rn, dn, en);
  nand (q,  sn, qn);
  nand (qn, rn, q);
endmodule
`,d:`module d_latch(input en, d, output q, qn);
  assign q  = en ? d : q;
  assign qn = ~q;
endmodule
`,b:`module d_latch(input en, d, output reg q, output qn);
  always @(*)
    if (en) q = d;         // no else: latch
  assign qn = ~q;
endmodule
`},
qa:[['Latch versus flip-flop: give the key differences.','A latch is level-sensitive and transparent while enabled. A flip-flop samples only at a clock edge. Latches are smaller but harder to time, so most RTL uses flip-flops.',1],
['Which coding mistakes infer a latch, and how do you avoid them?','A missing else, a missing case item or default, or an output not assigned on some path. Fix: give every output a default value at the top of the always block.'],
['Build a D latch from one 2:1 mux.','Select = EN, I1 = D, I0 = Q (feedback).']]},

{id:'sr-ff',u:3,t:'SR flip-flop and triggering',pg:'126–129',
k:['A **flip-flop** changes only at a **clock edge**. **↑** = positive edge, **↓** = negative edge.','Same rules as the SR latch: set, reset, hold, and 11 is not allowed.'],
eq:['Q(next) = S + R\'Q   (S·R = 0)','T = Ton + Toff ,  f = 1 / T'],
mem:['Triangle on the clock pin = edge-triggered. A bubble before it = negative edge.','@(posedge clk) for ↑, @(negedge clk) for ↓.'],
sim:{seq:1,rst:1,edge:'rising',in:[['s',1],['r',1]],out:[['q',1],['qn',1]],ok:i=>!(i.s&&i.r),okt:'S = R = 1 is not allowed',s0:0,next:sr,f:(i,q)=>[q,nq(q)]},
tt:{h:['Clock','S','R','Q(next)','State'],r:[['↑','0','0','Q','Hold'],['↑','0','1','0','Reset'],['↑','1','0','1','Set'],['↑','1','1','?','Not allowed'],['0 / 1','x','x','Q','Hold']]},
code:{s:LIB.dff+`
module sr_ff(input clk, rst, s, r, output q, qn);
  wire rn, h, d;
  not (rn, r);
  and (h, rn, q);
  or  (d, s, h);          // d = s + r'q
  dff f(clk, rst, d, q);
  not (qn, q);
endmodule
`,d:`module sr_ff(input clk, rst, s, r, output reg q, output qn);
  wire d;
  assign d  = s | (~r & q);
  assign qn = ~q;
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= d;
endmodule
`,b:`module sr_ff(input clk, rst, s, r, output reg q, output qn);
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else
      case ({s, r})
        2'b01: q <= 1'b0;
        2'b10: q <= 1'b1;
        2'b11: q <= 1'bx;
        default: q <= q;
      endcase
  assign qn = ~q;
endmodule
`},
qa:[['Level triggering versus edge triggering?','Level: the output can change for the whole time the clock is at the active level. Edge: the input is sampled once, at the transition.'],
['Write set-dominant behaviour for S = R = 1.','if (s) q <= 1; else if (r) q <= 0; The order of the if statements gives the priority.']]},

{id:'d-ff',u:3,t:'D flip-flop',pg:'129–130',
k:['Copies **D to Q at the clock edge** and holds it for the rest of the cycle.','The most used storage element in ASIC and FPGA design.','Built from **two D latches**: master and slave with opposite enables.'],
eq:['Q(next) = D','Tclk ≥ Tclk-q + Tcomb(max) + Tsetup','Tclk-q + Tcomb(min) ≥ Thold'],
mem:['**Setup**: D stable before the edge. **Hold**: D stable after the edge.','A setup problem can be fixed by a slower clock. A hold problem cannot.','Use **<=** (non-blocking) in clocked blocks.'],
sim:{seq:1,edge:'rising',in:[['d',1]],out:[['q',1],['qn',1]],s0:0,next:i=>i.d,f:(i,q)=>[q,1-q]},
tt:{h:['Clock','D','Q(next)'],r:[['↑','0','0'],['↑','1','1'],['0 / 1','x','Q (hold)']]},
code:{s:`module d_latch(input en, d, output q);
  assign q = en ? d : q;
endmodule

module d_ff(input clk, d, output q, qn);
  wire m, clkn;
  not (clkn, clk);
  d_latch master(clkn, d, m);     // open while clk = 0
  d_latch slave (clk,  m, q);     // open while clk = 1
  not (qn, q);
endmodule
`,d:`module d_ff(input clk, d, output q, qn);
  wire m;
  assign m  = clk ? m : d;        // master latch
  assign q  = clk ? m : q;        // slave latch
  assign qn = ~q;
endmodule
`,b:`module d_ff(input clk, d, output reg q, output qn);
  always @(posedge clk)
    q <= d;
  assign qn = ~q;
endmodule
`},
qa:[['Write a D flip-flop with asynchronous reset, then with synchronous reset.','Async: always @(posedge clk or posedge rst) if (rst) q <= 0; else q <= d;\nSync: always @(posedge clk) if (rst) q <= 0; else q <= d;\nThe only difference is rst in the sensitivity list.',1],
['Blocking versus non-blocking: what does always @(posedge clk) begin b = a; c = b; end give?','c gets the new a, so b and c hold the same value: effectively one flip-flop of delay. With <= , c gets the old b, which makes a proper 2-stage shift register.',1],
['Tclk-q = 1 ns, logic = 5 ns, setup = 1 ns. Maximum clock frequency?','T = 1 + 5 + 1 = 7 ns, so f ≈ 143 MHz.']]},

{id:'jk-ff',u:3,t:'JK flip-flop and race-around',pg:'130–133',
k:['Fixes the SR problem: **J = K = 1 toggles** the output.','J acts as set, K acts as reset.','**Race-around**: in a level-triggered JK with J = K = 1, Q keeps toggling while the clock is high.'],
eq:['Q(next) = JQ\' + K\'Q','S = JQ\' ,  R = KQ','Race-around occurs when tp > Δt (pulse longer than gate delay)'],
mem:['Three fixes: edge triggering, tp < Δt, or master-slave.','00 hold, 01 reset, 10 set, 11 toggle.'],
sim:{seq:1,rst:1,edge:'rising',in:[['j',1],['k',1]],out:[['q',1],['qn',1]],s0:0,init:{j:1,k:1},next:(i,q)=>jk(i.j,i.k,q),f:(i,q)=>[q,1-q]},
tt:{h:['J','K','Q(next)','State'],r:[['0','0','Q','Hold'],['0','1','0','Reset'],['1','0','1','Set'],['1','1','Q\'','Toggle']]},
code:{s:LIB.dff+`
module jk_ff(input clk, rst, j, k, output q, qn);
  wire kn, a, b, d;
  not (qn, q);
  not (kn, k);
  and (a, j,  qn);
  and (b, kn, q);
  or  (d, a, b);          // d = jq' + k'q
  dff f(clk, rst, d, q);
endmodule
`,d:`module jk_ff(input clk, rst, j, k, output reg q, output qn);
  wire d;
  assign d  = (j & ~q) | (~k & q);
  assign qn = ~q;
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= d;
endmodule
`,b:`module jk_ff(input clk, rst, j, k, output reg q, output qn);
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else
      case ({j, k})
        2'b00: q <= q;
        2'b01: q <= 1'b0;
        2'b10: q <= 1'b1;
        2'b11: q <= ~q;
      endcase
  assign qn = ~q;
endmodule
`},
qa:[['What is race-around and how do you remove it?','With J = K = 1 and a level-sensitive clock, Q feeds back and toggles many times in one pulse. Use edge triggering, a master-slave structure, or a pulse shorter than the gate delay.'],
['Why are JK flip-flops rare in modern chips?','Standard-cell libraries and synthesis tools are built around D flip-flops. JK behaviour is just a D flip-flop with a little logic in front.']]},

{id:'master-slave-jk',u:3,t:'Master-slave JK flip-flop',pg:'133–135',
k:['Two latches in series: **master** works while clk = 1, **slave** works while clk = 0.','Output changes at the **falling edge**, once per pulse, so **no race-around**.'],
eq:['Master: Y ← JQ\' + (KQ)\'Y   while clk = 1','Slave: Q ← Y   while clk = 0'],
mem:['Weak point: **1s catching**. A short glitch on J or K while clk = 1 can be stored by the master.','A true edge-triggered flip-flop does not have this problem.'],
sim:{seq:1,rst:1,edge:'falling',in:[['j',1],['k',1]],out:[['q',1],['qn',1]],s0:0,init:{j:1,k:1},next:(i,q)=>jk(i.j,i.k,q),f:(i,q)=>[q,1-q]},
tt:{h:['Clock','Master Y','Slave Q'],r:[['1','follows J, K','holds'],['↓ then 0','holds','copies Y']]},
code:{s:`module sr_latch(input en, rst, s, r, output reg q);
  always @(*)
    if (rst)    q <= #1 1'b0;       // #1 models gate delay
    else if (en) begin
      if (s)      q <= #1 1'b1;
      else if (r) q <= #1 1'b0;
    end
endmodule

module ms_jk(input clk, rst, j, k, output q, qn);
  wire s, r, y, yn, clkn;
  not (clkn, clk);
  not (qn, q);
  not (yn, y);
  and (s, j, qn);
  and (r, k, q);
  sr_latch master(clk,  rst, s, r,  y);
  sr_latch slave (clkn, rst, y, yn, q);
endmodule
`,d:`module ms_jk(input clk, rst, j, k, output q, qn);
  wire y;
  assign #1 y = rst ? 1'b0 : clk ? ((j & ~q) | (~(k & q) & y)) : y;
  assign #1 q = rst ? 1'b0 : clk ? q : y;
  assign qn = ~q;
endmodule
`,b:`module ms_jk(input clk, rst, j, k, output reg q, output qn);
  reg y;
  always @(posedge clk or posedge rst)     // master samples
    if (rst) y <= 1'b0;
    else     y <= (j & ~q) | (~k & q);
  always @(negedge clk or posedge rst)     // slave copies
    if (rst) q <= 1'b0;
    else     q <= y;
  assign qn = ~q;
endmodule
`},
qa:[['How does master-slave stop race-around?','Q can change only when clk = 0, but the master listens to J, K and Q only when clk = 1. So the new Q cannot reach the input in the same pulse.'],
['What is 1s catching?','While clk = 1, a momentary 1 on J (or K) sets (or resets) the master, and it stays that way even after the glitch is gone. The wrong value then moves to Q.']]},

{id:'t-ff',u:3,t:'T flip-flop',pg:'136–137',
k:['JK flip-flop with **J = K = T**.','**T = 0** holds, **T = 1** toggles.','With T = 1 the output has **half the clock frequency**.'],
eq:['Q(next) = T ⊕ Q','f(Q) = f(clk) / 2 when T = 1'],
mem:['Natural choice for counters: each bit either stays or toggles.','It needs a reset, since toggling alone never gives a known start value.'],
sim:{seq:1,rst:1,edge:'rising',in:[['t',1]],out:[['q',1],['qn',1]],s0:0,init:{t:1},next:(i,q)=>i.t^q,f:(i,q)=>[q,1-q]},
tt:{h:['T','Q(next)','State'],r:[['0','Q','Hold'],['1','Q\'','Toggle']]},
code:{s:LIB.dff+`
module t_ff(input clk, rst, t, output q, qn);
  wire d;
  xor (d, t, q);
  dff f(clk, rst, d, q);
  not (qn, q);
endmodule
`,d:`module t_ff(input clk, rst, t, output reg q, output qn);
  wire d;
  assign d  = t ^ q;
  assign qn = ~q;
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= d;
endmodule
`,b:`module t_ff(input clk, rst, t, output reg q, output qn);
  always @(posedge clk or posedge rst)
    if (rst)    q <= 1'b0;
    else if (t) q <= ~q;
  assign qn = ~q;
endmodule
`},
qa:[['Convert a D flip-flop into a T flip-flop.','D = T ⊕ Q. One XOR gate.',1],
['Your T flip-flop shows x forever in simulation. Why?','Without a reset, Q starts as x and ~x is still x. Add a reset or an initial value.']]},

{id:'ff-conversion',u:3,t:'Excitation tables and flip-flop conversion',pg:'137–140',
k:['**Characteristic table**: inputs → next state. **Excitation table**: wanted change → needed inputs.','Conversion steps: write the target\'s characteristic table, add the excitation of the flip-flop you have, simplify with a K-map.'],
eq:['SR → D:  S = D, R = D\'','D → T:  D = T ⊕ Q','SR → JK:  S = JQ\', R = KQ','D → JK:  D = JQ\' + K\'Q'],
mem:['Easiest route: put the target\'s characteristic equation in front of a D flip-flop.','The code here is the SR → JK conversion from your notes.'],
sim:{seq:1,rst:1,edge:'rising',in:[['j',1],['k',1]],out:[['q',1]],s0:0,init:{j:1,k:0},next:(i,q)=>jk(i.j,i.k,q),f:(i,q)=>[q]},
tt:{h:['Q → Q(next)','S R','J K','D','T'],r:[['0 → 0','0 x','0 x','0','0'],['0 → 1','1 0','1 x','1','1'],['1 → 0','0 1','x 1','0','1'],['1 → 1','x 0','x 0','1','0']]},
code:{s:`module srff(input clk, rst, s, r, output reg q);
  always @(posedge clk or posedge rst)
    if (rst)    q <= 1'b0;
    else if (s) q <= 1'b1;
    else if (r) q <= 1'b0;
endmodule

module jk_from_sr(input clk, rst, j, k, output q);
  wire qn, s, r;
  not (qn, q);
  and (s, j, qn);         // S = JQ'
  and (r, k, q);          // R = KQ
  srff f(clk, rst, s, r, q);
endmodule
`,d:`module jk_from_sr(input clk, rst, j, k, output reg q);
  wire s, r;
  assign s = j & ~q;
  assign r = k & q;
  always @(posedge clk or posedge rst)
    if (rst) q <= 1'b0;
    else     q <= s | (~r & q);
endmodule
`,b:`module jk_from_sr(input clk, rst, j, k, output reg q);
  always @(posedge clk or posedge rst)
    if (rst)          q <= 1'b0;
    else if (j & ~q)  q <= 1'b1;
    else if (k & q)   q <= 1'b0;
endmodule
`},
qa:[['Convert a T flip-flop into a D flip-flop.','T = D ⊕ Q. Toggle only when the wanted value differs from the present one.',1],
['Why does the JK excitation table have so many don\'t cares?','Each transition can be made in two ways. 0 → 1 works with set (10) or toggle (11), so K does not matter. More don\'t cares give simpler K-maps.']]},

{id:'moore-fsm',u:3,t:'Moore machine and FSM design steps',pg:'140–147',
k:['**Moore**: the output depends only on the **present state**.','Blocks: next-state logic → state register → output logic.','**Steps**: state diagram → state table → reduce → assign codes → choose FF → excitation → K-map → circuit.'],
eq:['2ⁿ ≥ N  (n flip-flops, N states)','Notes example: TA = QA·X + QB','TB = QA\' ,  Y = QA'],
mem:['The code is the 3-state example from your notes: a → b → c, and c → a when X = 1.','The output changes only after a clock edge, so Moore outputs are glitch-safer.'],
sim:{seq:1,rst:1,edge:'rising',in:[['x',1]],out:[['state',2],['y',1]],s0:0,init:{x:1},next:(i,s)=>s==0?1:s==1?2:s==2?(i.x?0:2):0,f:(i,s)=>[s,s>>1]},
tt:{h:['State','Next, X = 0','Next, X = 1','Y'],r:[['a = 00','b','b','0'],['b = 01','c','c','0'],['c = 10','c','a','1']]},
code:{s:LIB.tff+`
module moore_fsm(input clk, rst, x, output [1:0] state, output y);
  wire ta, tb, t0;
  and (t0, state[1], x);
  or  (ta, t0, state[0]);        // TA = QA.X + QB
  not (tb, state[1]);            // TB = QA'
  tff fa(clk, rst, ta, state[1]);
  tff fb(clk, rst, tb, state[0]);
  buf (y, state[1]);
endmodule
`,d:`module moore_fsm(input clk, rst, x, output reg [1:0] state, output y);
  wire [1:0] next;
  assign next[1] = state[0] | (state[1] & ~x);
  assign next[0] = ~state[1] & ~state[0];
  assign y = state[1];
  always @(posedge clk or posedge rst)
    if (rst) state <= 2'b00;
    else     state <= next;
endmodule
`,b:`module moore_fsm(input clk, rst, x, output reg [1:0] state, output reg y);
  localparam A = 2'b00, B = 2'b01, C = 2'b10;
  reg [1:0] next;

  always @(posedge clk or posedge rst)     // 1. state register
    if (rst) state <= A;
    else     state <= next;

  always @(*)                              // 2. next state
    case (state)
      A:       next = B;
      B:       next = C;
      C:       next = x ? A : C;
      default: next = A;
    endcase

  always @(*)                              // 3. output
    y = (state == C);
endmodule
`},
qa:[['Moore versus Mealy: compare them.','Moore: output from state only, usually one more state, output appears a clock later, cleaner. Mealy: output from state and input, fewer states, reacts in the same cycle, but input glitches can reach the output.',1],
['Why write an FSM with separate always blocks?','The clocked block holds only the state (<=). The combinational blocks hold next-state and output logic (=). It is easier to read and avoids unwanted registers and latches.'],
['Binary, Gray or one-hot encoding?','Binary: fewest flip-flops. Gray: one bit changes per step, low switching. One-hot: one flip-flop per state, fast and simple decoding, popular on FPGAs.']]},

{id:'mealy-fsm',u:3,t:'Mealy machine and sequence detector',pg:'141–145',
k:['**Mealy**: the output depends on the **present state and the input**.','Usually needs **fewer states** than Moore for the same job.','The code detects **1011 with overlap**, the most common interview FSM. Your notes cover the Mealy theory; this example is added.'],
eq:['DA = B·X\' + A·B\'·X','DB = X','Y = A·B·X'],
mem:['State = how much of the pattern has matched: S0 none, S1 "1", S2 "10", S3 "101".','Overlap: after 1011 go to S1, because the last 1 can start a new match.'],
sim:{seq:1,rst:1,edge:'rising',in:[['x',1]],out:[['state',2],['y',1]],s0:0,init:{x:1},next:(i,s)=>[[0,1],[2,1],[0,3],[2,1]][s][i.x],f:(i,s)=>[s,+(s==3&&i.x==1)]},
tt:{h:['State','X = 0','X = 1'],r:[['S0','S0 / 0','S1 / 0'],['S1','S2 / 0','S1 / 0'],['S2','S0 / 0','S3 / 0'],['S3','S2 / 0','S1 / 1']]},
code:{s:LIB.dff+`
module seq1011(input clk, rst, x, output [1:0] state, output y);
  wire a = state[1], b = state[0];
  wire xn, bn, t1, t2, da;
  not (xn, x);
  not (bn, b);
  and (t1, b, xn);
  and (t2, a, bn, x);
  or  (da, t1, t2);
  dff fa(clk, rst, da, state[1]);
  dff fb(clk, rst, x,  state[0]);
  and (y, a, b, x);
endmodule
`,d:`module seq1011(input clk, rst, x, output reg [1:0] state, output y);
  wire [1:0] next;
  assign next[1] = (state[0] & ~x) | (state[1] & ~state[0] & x);
  assign next[0] = x;
  assign y = state[1] & state[0] & x;
  always @(posedge clk or posedge rst)
    if (rst) state <= 2'b00;
    else     state <= next;
endmodule
`,b:`module seq1011(input clk, rst, x, output reg [1:0] state, output reg y);
  localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3;
  reg [1:0] next;

  always @(posedge clk or posedge rst)
    if (rst) state <= S0;
    else     state <= next;

  always @(*) begin
    y = 1'b0;
    case (state)
      S0: next = x ? S1 : S0;
      S1: next = x ? S1 : S2;
      S2: next = x ? S3 : S0;
      S3: begin
            next = x ? S1 : S2;
            y    = x;
          end
    endcase
  end
endmodule
`},
qa:[['How many states does a 1011 detector need in Mealy and in Moore?','Mealy 4 (pattern length). Moore 5 (one extra state that shows "found").',1],
['What changes for a non-overlapping detector?','After a match go to S0, not S1. The bits of one match are not reused.'],
['How do you remove glitches from a Mealy output?','Register it. The output then comes one clock later but is clean.']]},

{id:'state-reduction',u:3,t:'State reduction and assignment',pg:'147–155',
k:['Two states are **equivalent** if, for every input, they give the **same output** and go to the **same (or equivalent) next state**.','Remove one of them and replace it everywhere. **Repeat** until no pair is left.','Fewer states can mean fewer flip-flops.'],
eq:['Flip-flops: 2ⁿ ≥ N','5 states → 3 FFs. After reduction 4 states → 2 FFs'],
mem:['Notes example: c and e are equal, so e is replaced by c.','Unused codes can be don\'t cares, but real designs add a safe default state.'],
sim:{seq:1,rst:1,edge:'rising',in:[['x',1]],out:[['state',2],['y',1]],s0:0,next:(i,s)=>[[1,2],[3,2],[2,3],[0,3]][s][i.x],f:(i,s)=>[s,[[0,0],[1,0],[0,1],[0,0]][s][i.x]]},
tt:{h:['State','Next, X = 0','Next, X = 1','Y, X = 0','Y, X = 1'],r:[['a = 00','b','c','0','0'],['b = 01','d','c','1','0'],['c = 10','c','d','0','1'],['d = 11','a','d','0','0']]},
code:{s:LIB.dff+`
module reduced_fsm(input clk, rst, x, output [1:0] state, output y);
  wire a = state[1], b = state[0];
  wire an, bn, xn, ab, da, db, y0, y1;
  not  (an, a);
  not  (bn, b);
  not  (xn, x);
  xor  (ab, a, b);
  or   (da, x, ab);              // DA = X + (A xor B)
  xnor (db, a, x);               // DB = A xnor X
  dff fa(clk, rst, da, state[1]);
  dff fb(clk, rst, db, state[0]);
  and  (y0, an, b,  xn);
  and  (y1, a,  bn, x);
  or   (y, y0, y1);
endmodule
`,d:`module reduced_fsm(input clk, rst, x, output reg [1:0] state, output y);
  wire a = state[1], b = state[0];
  wire [1:0] next;
  assign next = {x | (a ^ b), ~(a ^ x)};
  assign y = (~a & b & ~x) | (a & ~b & x);
  always @(posedge clk or posedge rst)
    if (rst) state <= 2'b00;
    else     state <= next;
endmodule
`,b:`module reduced_fsm(input clk, rst, x, output reg [1:0] state, output reg y);
  localparam A = 2'd0, B = 2'd1, C = 2'd2, D = 2'd3;
  reg [1:0] next;

  always @(posedge clk or posedge rst)
    if (rst) state <= A;
    else     state <= next;

  always @(*)
    case (state)
      A: begin next = x ? C : B; y = 1'b0; end
      B: begin next = x ? C : D; y = ~x;   end
      C: begin next = x ? D : C; y = x;    end
      D: begin next = x ? D : A; y = 1'b0; end
    endcase
endmodule
`},
qa:[['When are two states equivalent?','For each input they produce the same output and move to the same or equivalent states.'],
['An FSM has 9 states. Minimum flip-flops? With one-hot?','4 with binary encoding (2⁴ = 16 ≥ 9). 9 with one-hot.'],
['Does reducing states always reduce hardware?','No. Going from 7 to 5 states still needs 3 flip-flops, though the extra don\'t cares may simplify the logic.']]},

{id:'hazards',u:3,t:'Hazards',pg:'156–159',
k:['A **hazard** is an unwanted glitch caused by **unequal path delays**.','**Static-1**: output should stay 1 but dips to 0. **Static-0**: should stay 0 but spikes to 1.','**Dynamic**: output changes several times when it should change once. **Essential**: only in sequential (asynchronous) circuits.'],
eq:['T = Σm(1,3,4,5) = XY\' + X\'Z   (has a static-1 hazard)','T = XY\' + X\'Z + Y\'Z   (hazard-free)'],
mem:['Cure in a K-map: add a **redundant group** that covers the gap between two neighbouring groups.','In synchronous design, glitches die out before the next clock edge, so setup time protects you.'],
sim:{in:[['x',1],['y',1],['z',1]],out:[['t',1]],f:i=>[(i.x&(1-i.y))|((1-i.x)&i.z)],init:{x:1,y:0,z:1}},
code:{s:`module hazard_free(input x, y, z, output t);
  wire xn, yn, p, q, r;
  not (xn, x);
  not (yn, y);
  and (p, x,  yn);
  and (q, xn, z);
  and (r, yn, z);         // redundant term removes the glitch
  or  (t, p, q, r);
endmodule
`,d:`module hazard_free(input x, y, z, output t);
  assign t = (x & ~y) | (~x & z) | (~y & z);
endmodule
`,b:`module hazard_free(input x, y, z, output reg t);
  always @(*)
    case ({x, y, z})
      3'd1, 3'd3, 3'd4, 3'd5: t = 1'b1;
      default:                t = 1'b0;
    endcase
endmodule
`},
qa:[['Why do glitches occur and how do you deal with them?','Signals reach a gate through paths with different delays. Add redundant K-map terms, balance the paths, or register the output.',1],
['Where are glitches dangerous even in synchronous designs?','On clocks, asynchronous resets and latch enables, and on signals crossing clock domains. Gate clocks with a proper clock-gating cell, not a bare AND.'],
['Will synthesis keep the redundant term?','Usually not. The optimizer sees it as unnecessary and removes it, unless you tell the tool to preserve it.']]},

{id:'siso-sipo',u:4,t:'Shift registers: SISO and SIPO',pg:'160–162',
k:['A **register** is a group of flip-flops with one clock. A **shift register** passes bits along the chain.','**SISO**: serial in, serial out. **SIPO**: serial in, all bits read together.','Same circuit. Only the outputs you use differ.'],
eq:['QA ← Din, QB ← QA, QC ← QB, QD ← QC','n clocks to load n bits','Shift right by 1 = divide by 2 (unsigned)'],
mem:['SISO is used as a delay line. SIPO is the receive side of UART or SPI.','In code, q[3] is QA and q[0] is QD.'],
sim:{seq:1,rst:1,edge:'rising',in:[['din',1]],out:[['q',4],['sout',1]],s0:0,init:{din:1},next:(i,s)=>(i.din<<3)|(s>>1),f:(i,s)=>[s,s&1]},
tt:{h:['Clock','Din','QA QB QC QD'],r:[['0','','0 0 0 0'],['1','1','1 0 0 0'],['2','1','1 1 0 0'],['3','0','0 1 1 0'],['4','1','1 0 1 1']]},
code:{s:LIB.dff+`
module shift_reg(input clk, rst, din, output [3:0] q, output sout);
  dff fa(clk, rst, din,  q[3]);
  dff fb(clk, rst, q[3], q[2]);
  dff fc(clk, rst, q[2], q[1]);
  dff fd(clk, rst, q[1], q[0]);
  buf (sout, q[0]);               // SISO output
endmodule
`,d:`module shift_reg(input clk, rst, din, output reg [3:0] q, output sout);
  wire [3:0] next;
  assign next = {din, q[3:1]};
  assign sout = q[0];
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else     q <= next;
endmodule
`,b:`module shift_reg(input clk, rst, din, output reg [3:0] q, output sout);
  integer i;
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else begin
      q[3] <= din;
      for (i = 0; i < 3; i = i + 1)
        q[i] <= q[i+1];
    end
  assign sout = q[0];
endmodule
`},
qa:[['Explain SISO, SIPO, PISO and PIPO and how many clocks each needs for 4 bits.','To load and read 4 bits. SISO: 4 to load + 3 more to read. SIPO: 4, then all bits are visible. PISO: 1 to load + 3 to shift out. PIPO: 1.',1],
['What happens if you use = in the for loop version?','The result depends on statement order. With din written first and the loop copying upward bits, some stages would see already-updated values and bits get lost. <= always reads the old values.']]},

{id:'pipo',u:4,t:'Register with parallel load (PIPO)',pg:'162',
k:['All bits are **loaded together** in one clock and read together.','A **load enable** decides between new data and hold.','This is the plain register used everywhere in a data path.'],
eq:['Q(next) = Load·D + Load\'·Q'],
mem:['The enable is a **2:1 mux in front of D**. The clock itself is not gated.','A missing else in a **clocked** block means "hold", and does not make a latch.'],
sim:{seq:1,rst:1,edge:'rising',in:[['load',1],['d',4]],out:[['q',4]],s0:0,init:{load:1,d:9},next:(i,s)=>i.load?i.d:s,f:(i,s)=>[s]},
tt:{h:['Clock','Load','Q(next)'],r:[['↑','0','Q (hold)'],['↑','1','D']]},
code:{s:LIB.dff+`
module mux2(input a, b, s, output y);
  assign y = s ? b : a;
endmodule

module pipo(input clk, rst, load, input [3:0] d, output [3:0] q);
  wire [3:0] n;
  mux2 m[3:0](q, d, load, n);     // array of 4 muxes
  dff  f[3:0](clk, rst, n, q);
endmodule
`,d:`module pipo(input clk, rst, load, input [3:0] d, output reg [3:0] q);
  wire [3:0] next;
  assign next = load ? d : q;
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else     q <= next;
endmodule
`,b:`module pipo(input clk, rst, load, input [3:0] d, output reg [3:0] q);
  always @(posedge clk or posedge rst)
    if (rst)       q <= 4'b0000;
    else if (load) q <= d;
endmodule
`},
qa:[['Why not write assign gclk = clk & load; and clock the register with gclk?','load can change while clk is high and create a glitch or a short pulse. Use an enable mux, or a latch-based clock-gating cell when saving power.'],
['Asynchronous preset and clear: which one wins?','Whichever is tested first in the always block. Real cells define their own priority, and driving both together should be avoided.']]},

{id:'piso',u:4,t:'Parallel in, serial out (PISO)',pg:'163–164',
k:['Loads n bits together, then sends them out **one per clock**.','Control: **shift/load\' = 0** loads, **1** shifts.','Used on the transmit side of UART and SPI.'],
eq:['Stage input: Dᵢ = Shift·Qᵢ₋₁ + Shift\'·Xᵢ'],
mem:['Each stage except the first has AND-AND-OR logic, which is just a 2:1 mux.','QD (bit 0) leaves first.'],
sim:{seq:1,rst:1,edge:'rising',in:[['shift',1],['x',4]],out:[['q',4],['sout',1]],s0:0,init:{shift:0,x:11},next:(i,s)=>i.shift?s>>1:i.x,f:(i,s)=>[s,s&1]},
tt:{h:['Shift/load\'','Action'],r:[['0','Load XA XB XC XD'],['1','Shift right, 0 enters QA']]},
code:{s:LIB.dff+`
module mux2(input a, b, s, output y);
  wire ns, t0, t1;
  not (ns, s);
  and (t0, a, ns);
  and (t1, b, s);
  or  (y, t0, t1);
endmodule

module piso(input clk, rst, shift, input [3:0] x,
            output [3:0] q, output sout);
  wire [3:0] n;
  mux2 m3(x[3], 1'b0, shift, n[3]);
  mux2 m2(x[2], q[3], shift, n[2]);
  mux2 m1(x[1], q[2], shift, n[1]);
  mux2 m0(x[0], q[1], shift, n[0]);
  dff f3(clk, rst, n[3], q[3]);
  dff f2(clk, rst, n[2], q[2]);
  dff f1(clk, rst, n[1], q[1]);
  dff f0(clk, rst, n[0], q[0]);
  buf (sout, q[0]);
endmodule
`,d:`module piso(input clk, rst, shift, input [3:0] x,
            output reg [3:0] q, output sout);
  wire [3:0] next;
  assign next = shift ? {1'b0, q[3:1]} : x;
  assign sout = q[0];
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else     q <= next;
endmodule
`,b:`module piso(input clk, rst, shift, input [3:0] x,
            output reg [3:0] q, output sout);
  always @(posedge clk or posedge rst)
    if (rst)        q <= 4'b0000;
    else if (shift) q <= q >> 1;
    else            q <= x;
  assign sout = q[0];
endmodule
`},
qa:[['How do you make this register send the MSB first?','Shift left and take sout from q[3].'],
['How does the receiver know when a word is complete?','A small counter counts the shifts and raises a "done" flag after n clocks, or a separate frame or select line marks the word.']]},

{id:'universal-shift',u:4,t:'Universal shift register',pg:'164–165',
k:['Can **hold, shift right, shift left and load** in parallel.','Each bit = **one 4:1 mux + one D flip-flop**.','S1 S0 go to every mux as common select lines.'],
eq:['00: Q    01: {SR, Q3..Q1}    10: {Q2..Q0, SL}    11: I'],
mem:['It can act as SISO, SIPO, PISO or PIPO.','Right shift takes the serial bit at the MSB side. Left shift takes it at the LSB side.'],
sim:{seq:1,rst:1,edge:'rising',in:[['s',2],['i',4],['sr',1],['sl',1]],out:[['q',4]],s0:0,init:{s:3,i:6,sr:1,sl:0},next:(i,q)=>[q,(i.sr<<3)|(q>>1),((q<<1)&15)|i.sl,i.i][i.s],f:(i,q)=>[q]},
tt:{h:['S1','S0','Operation'],r:[['0','0','No change'],['0','1','Shift right'],['1','0','Shift left'],['1','1','Parallel load']]},
code:{s:LIB.dff+`
module mux4(input a, b, c, d, input [1:0] s, output y);
  assign y = s[1] ? (s[0] ? d : c) : (s[0] ? b : a);
endmodule

module universal_sr(input clk, rst, input [1:0] s, input [3:0] i,
                    input sr, sl, output [3:0] q);
  wire [3:0] n;
  //        hold  right  left  load
  mux4 m3(q[3], sr,   q[2], i[3], s, n[3]);
  mux4 m2(q[2], q[3], q[1], i[2], s, n[2]);
  mux4 m1(q[1], q[2], q[0], i[1], s, n[1]);
  mux4 m0(q[0], q[1], sl,   i[0], s, n[0]);
  dff f3(clk, rst, n[3], q[3]);
  dff f2(clk, rst, n[2], q[2]);
  dff f1(clk, rst, n[1], q[1]);
  dff f0(clk, rst, n[0], q[0]);
endmodule
`,d:`module universal_sr(input clk, rst, input [1:0] s, input [3:0] i,
                    input sr, sl, output reg [3:0] q);
  wire [3:0] next;
  assign next = (s == 2'b00) ? q :
                (s == 2'b01) ? {sr, q[3:1]} :
                (s == 2'b10) ? {q[2:0], sl} : i;
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else     q <= next;
endmodule
`,b:`module universal_sr(input clk, rst, input [1:0] s, input [3:0] i,
                    input sr, sl, output reg [3:0] q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else
      case (s)
        2'b00: q <= q;
        2'b01: q <= {sr, q[3:1]};
        2'b10: q <= {q[2:0], sl};
        2'b11: q <= i;
      endcase
endmodule
`},
qa:[['What must SR be for an arithmetic right shift?','Connect SR to q[3], so the sign bit is copied. For a logical shift, SR = 0.'],
['How do you turn this into a rotate-left register?','Set S = 10 and connect SL to q[3].']]},

{id:'serial-adder',u:4,t:'Serial adder and serial transfer',pg:'165–167',
k:['Adds two numbers **one bit per clock**, LSB first, using **a single full adder**.','A **D flip-flop stores the carry** for the next bit.','The sum shifts back into register A: **A ← A + B**.'],
eq:['n-bit addition takes n clocks','Notes example: 1011 + 1001 = 1 0100  (A = 0100, carry FF = 1)'],
mem:['Serial: small but slow. Parallel: big but fast.','Serial transfer: connect SO of A to its own SI, and to B. After n clocks B = A and A is unchanged.'],
sim:{seq:1,rst:1,edge:'rising',in:[['load',1],['a',4],['b',4]],out:[['acc',4],['carry',1]],s0:[0,0,0],init:{load:1,a:11,b:9},next:(i,s)=>{if(i.load)return[i.a,i.b,0];const t=(s[0]&1)+(s[1]&1)+s[2];return[((t&1)<<3)|(s[0]>>1),s[1]>>1,t>>1]},f:(i,s)=>[s[0],s[2]]},
tt:{h:['Clock','A register','B register','Carry'],r:[['load','1011','1001','0'],['1','0101','0100','1'],['2','0010','0010','1'],['3','1001','0001','0'],['4','0100','0000','1']]},
code:{s:LIB.fa+'\n'+LIB.dff+`
module shreg(input clk, rst, load, input [3:0] d, input si, output [3:0] q);
  wire [3:0] n = load ? d : {si, q[3:1]};
  dff f[3:0](clk, rst, n, q);
endmodule

module serial_adder(input clk, rst, load, input [3:0] a, b,
                    output [3:0] acc, output carry);
  wire [3:0] qb;
  wire s, co, cn, ln;
  shreg ra(clk, rst, load, a, s,    acc);
  shreg rb(clk, rst, load, b, 1'b0, qb);
  full_adder fa(acc[0], qb[0], carry, s, co);
  not (ln, load);
  and (cn, co, ln);               // clear carry on load
  dff fc(clk, rst, cn, carry);
endmodule
`,d:`module serial_adder(input clk, rst, load, input [3:0] a, b,
                    output reg [3:0] acc, output reg carry);
  reg  [3:0] rb;
  wire s, co;
  assign s  = acc[0] ^ rb[0] ^ carry;
  assign co = (acc[0] & rb[0]) | (carry & (acc[0] ^ rb[0]));
  always @(posedge clk or posedge rst)
    if (rst) {acc, rb, carry} <= 9'd0;
    else     {acc, rb, carry} <= load ? {a, b, 1'b0}
                                      : {s, acc[3:1], 1'b0, rb[3:1], co};
endmodule
`,b:`module serial_adder(input clk, rst, load, input [3:0] a, b,
                    output reg [3:0] acc, output reg carry);
  reg [3:0] rb;
  always @(posedge clk or posedge rst)
    if (rst) begin
      acc <= 0; rb <= 0; carry <= 0;
    end else if (load) begin
      acc <= a; rb <= b; carry <= 0;
    end else begin
      {carry, acc[3]} <= acc[0] + rb[0] + carry;
      acc[2:0]        <= acc[3:1];
      rb              <= {1'b0, rb[3:1]};
    end
endmodule
`},
qa:[['Serial adder versus parallel adder?','Serial: 1 full adder + 1 flip-flop, n clocks. Parallel: n full adders, 1 clock but a longer combinational path.'],
['Why must the LSB go first?','The carry moves from low bits to high bits. Each step needs the carry of the step before.']]},

{id:'ripple-counter',u:4,t:'Asynchronous (ripple) up and down counter',pg:'168–171',
k:['Each flip-flop **clocks the next one**. All T = 1.','**Negative edge + Q → next clock** counts up. **Negative edge + Q\' → next clock** counts down.','Simple hardware, but delays add up.'],
eq:['MOD = 2ⁿ','Tclk ≥ n × tpd(FF)','f(Qᵢ) = f(clk) / 2ⁱ⁺¹'],
mem:['Memory trick: negative edge with Q = up. Change one thing (edge or Q\') and it counts down. Change both and it counts up again.','While rippling, wrong counts appear for a moment. Decoding them causes glitches.'],
sim:{seq:1,rst:1,edge:'falling',in:[],out:[['q',3]],s0:0,next:(i,s)=>(s+1)&7,f:(i,s)=>[s]},
tt:{h:['Clock','QC QB QA'],r:[['0','0 0 0'],['1','0 0 1'],['2','0 1 0'],['3','0 1 1'],['4','1 0 0'],['5','1 0 1'],['6','1 1 0'],['7','1 1 1'],['8','0 0 0']]},
code:{s:LIB.tffn+`
module ripple_up(input clk, rst, output [2:0] q);
  tff_neg a(clk,  rst, q[0]);
  tff_neg b(q[0], rst, q[1]);     // Q drives the next clock
  tff_neg c(q[1], rst, q[2]);     // use ~q for a down counter
endmodule
`,d:`module ripple_up(input clk, rst, output reg [2:0] q);
  wire [2:0] next;
  assign next = ~q;                        // every bit toggles
  always @(negedge clk  or posedge rst) if (rst) q[0] <= 1'b0; else q[0] <= next[0];
  always @(negedge q[0] or posedge rst) if (rst) q[1] <= 1'b0; else q[1] <= next[1];
  always @(negedge q[1] or posedge rst) if (rst) q[2] <= 1'b0; else q[2] <= next[2];
endmodule
`,b:`module ripple_up(input clk, rst, output reg [2:0] q);
  wire [2:0] ck = {q[1:0], clk};           // clock of each stage
  genvar i;
  generate
    for (i = 0; i < 3; i = i + 1) begin : stage
      always @(negedge ck[i] or posedge rst)
        if (rst) q[i] <= 1'b0;
        else     q[i] <= ~q[i];
    end
  endgenerate
endmodule
`},
qa:[['Synchronous versus asynchronous counters?','Synchronous: one common clock, fast, no ripple glitches, more logic. Asynchronous: each stage clocks the next, simple, slow, momentary wrong counts.',1],
['Each flip-flop has a 10 ns delay. Maximum clock for a 4-bit ripple counter?','T ≥ 4 × 10 = 40 ns, so 25 MHz.'],
['Is a ripple counter good RTL practice?','Usually not. Using data outputs as clocks creates many small clock domains and makes timing analysis hard. It is sometimes used for low-power clock division.']]},

{id:'decade-counter',u:4,t:'Asynchronous decade (MOD-10) counter',pg:'172–173',
k:['A 4-bit ripple counter that is **cleared as soon as it reaches 1010**.','The state 1010 exists only for a few nanoseconds.','Also called a BCD counter.'],
eq:['Clear = QD · QB   (1010)','For MOD-N: decode N, not N − 1','MOD-12: Clear = QD · QC   (1100)'],
mem:['**Correction to your notes (p. 173)**: with an asynchronous clear, the MOD-12 counter must decode **1100 (12)**. Decoding 1011 clears it at 11 and gives MOD-11.','With a **synchronous** clear you decode N − 1.'],
sim:{seq:1,rst:1,edge:'falling',in:[],out:[['q',4]],s0:0,next:(i,s)=>(s+1)%10,f:(i,s)=>[s]},
tt:{h:['Clock','QD QC QB QA'],r:[['0','0 0 0 0'],['1','0 0 0 1'],['…','…'],['8','1 0 0 0'],['9','1 0 0 1'],['10','1 0 1 0 → 0 0 0 0']]},
code:{s:LIB.tffn+`
module decade(input clk, rst, output [3:0] q);
  wire hit, clr;
  and #2 (hit, q[3], q[1]);       // 1010 seen (#2 = gate delay)
  or     (clr, rst, hit);
  tff_neg a(clk,  clr, q[0]);
  tff_neg b(q[0], clr, q[1]);
  tff_neg c(q[1], clr, q[2]);
  tff_neg d(q[2], clr, q[3]);
endmodule
`,d:`module decade(input clk, rst, output reg [3:0] q);
  wire clr;
  assign #2 clr = rst | (q[3] & q[1]);
  always @(negedge clk  or posedge clr) if (clr) q[0] <= 1'b0; else q[0] <= ~q[0];
  always @(negedge q[0] or posedge clr) if (clr) q[1] <= 1'b0; else q[1] <= ~q[1];
  always @(negedge q[1] or posedge clr) if (clr) q[2] <= 1'b0; else q[2] <= ~q[2];
  always @(negedge q[2] or posedge clr) if (clr) q[3] <= 1'b0; else q[3] <= ~q[3];
endmodule
`,b:`module decade(input clk, rst, output reg [3:0] q);
  // same counting, written the recommended synchronous way
  always @(negedge clk or posedge rst)
    if (rst)            q <= 4'd0;
    else if (q == 4'd9) q <= 4'd0;
    else                q <= q + 4'd1;
endmodule
`},
qa:[['A counter with asynchronous clear uses Clear = QC·QB (3 bits). What is its modulus?','It clears at 110 = 6, so it is MOD-6 (0 to 5).',1],
['Why is clearing by decoding risky in real hardware?','The clear pulse ends as soon as the first flip-flop resets. A slower one may not get a long enough pulse. Synchronous clear avoids this.'],
['How do you build a MOD-60 counter?','Cascade MOD-10 and MOD-6. Moduli multiply: 10 × 6 = 60. This is the seconds counter of a clock.']]},

{id:'sync-updown',u:4,t:'Synchronous up / down counter',pg:'174–176, 183–185',
k:['All flip-flops share **one clock**. Logic decides which ones toggle.','**Up**: bit i toggles when all lower bits are 1. **Down**: when all lower bits are 0.','M = 1 counts up, M = 0 counts down.'],
eq:['Up:  T0 = 1, T1 = Q0, T2 = Q1Q0, T3 = Q2Q1Q0','Down:  T1 = Q0\', T2 = Q1\'Q0\'','Up/down:  TA = 1 ,  TB = M ⊙ QA','TC = M·QB·QA + M\'·QB\'·QA\''],
mem:['**Correction to your notes (p. 184)**: the first line for TC is right, but it does **not** simplify to M ⊙ QB ⊙ QA. Try M = 1, QB = QA = 0: the formula gives 0, the XNOR chain gives 1.','Tclk ≥ tpd(FF) + tpd(gates) + tsetup, much faster than ripple.'],
sim:{seq:1,rst:1,edge:'rising',in:[['m',1]],out:[['q',3]],s0:0,init:{m:1},next:(i,s)=>(s+(i.m?1:7))&7,f:(i,s)=>[s]},
tt:{h:['M','Sequence'],r:[['1','0 1 2 3 4 5 6 7 0 …'],['0','0 7 6 5 4 3 2 1 0 …']]},
code:{s:LIB.tff+`
module updown(input clk, rst, m, output [2:0] q);
  wire mn, na, nb, tb, u, d, tc;
  not  (mn, m);
  not  (na, q[0]);
  not  (nb, q[1]);
  xnor (tb, m, q[0]);
  and  (u, m,  q[1], q[0]);
  and  (d, mn, nb,   na);
  or   (tc, u, d);
  tff fa(clk, rst, 1'b1, q[0]);
  tff fb(clk, rst, tb,   q[1]);
  tff fc(clk, rst, tc,   q[2]);
endmodule
`,d:`module updown(input clk, rst, m, output reg [2:0] q);
  wire [2:0] t;
  assign t[0] = 1'b1;
  assign t[1] = ~(m ^ q[0]);
  assign t[2] = m ? &q[1:0] : ~|q[1:0];
  always @(posedge clk or posedge rst)
    if (rst) q <= 3'b000;
    else     q <= q ^ t;
endmodule
`,b:`module updown(input clk, rst, m, output reg [2:0] q);
  always @(posedge clk or posedge rst)
    if (rst)    q <= 3'd0;
    else if (m) q <= q + 3'd1;
    else        q <= q - 3'd1;
endmodule
`},
qa:[['Design a 2-bit up counter with D flip-flops.','D0 = Q0\', D1 = Q1 ⊕ Q0.',1],
['Do you need to write if (q == 7) q <= 0 for a 3-bit up counter?','No. 3-bit addition wraps from 111 to 000 by itself.'],
['How do you make the counter stop at its maximum?','Saturating counter: if (q != 3\'d7) q <= q + 1; Useful in branch predictors.']]},

{id:'mod-n',u:4,t:'Designing synchronous MOD-N counters',pg:'176–179',
k:['**Steps**: number of FFs → state diagram → excitation table → K-maps → circuit.','Unused states are **don\'t cares**.','Notes examples: **MOD-5 with JK** and **MOD-10 with T**.'],
eq:['MOD-5 (JK):  JC = QBQA, KC = 1','JB = KB = QA','JA = QC\', KA = 1','MOD-10 (T):  TD = QDQA + QCQBQA, TC = QBQA, TB = QD\'QA, TA = 1'],
mem:['A MOD-N counter divides frequency by N.','In code you skip the K-maps: compare with N − 1 and wrap.'],
sim:{seq:1,rst:1,edge:'rising',in:[],out:[['q',3]],s0:0,next:(i,s)=>(s+1)%5,f:(i,s)=>[s]},
tt:{h:['QC QB QA','Next','JC KC','JB KB','JA KA'],r:[['0 0 0','0 0 1','0 x','0 x','1 x'],['0 0 1','0 1 0','0 x','1 x','x 1'],['0 1 0','0 1 1','0 x','x 0','1 x'],['0 1 1','1 0 0','1 x','x 1','x 1'],['1 0 0','0 0 0','x 1','0 x','0 x']]},
code:{s:LIB.jkff+`
module mod5(input clk, rst, output [2:0] q);
  wire jc, ja;
  and (jc, q[1], q[0]);
  not (ja, q[2]);
  jkff fa(clk, rst, ja,   1'b1, q[0]);
  jkff fb(clk, rst, q[0], q[0], q[1]);
  jkff fc(clk, rst, jc,   1'b1, q[2]);
endmodule
`,d:`module mod5(input clk, rst, output reg [2:0] q);
  wire [2:0] next;
  assign next = (q == 3'd4) ? 3'd0 : q + 3'd1;
  always @(posedge clk or posedge rst)
    if (rst) q <= 3'd0;
    else     q <= next;
endmodule
`,b:`module mod5 #(parameter N = 5) (input clk, rst, output reg [2:0] q);
  always @(posedge clk or posedge rst)
    if (rst)         q <= 0;
    else if (q >= N-1) q <= 0;        // >= also recovers from bad states
    else             q <= q + 1;
endmodule
`},
qa:[['How many flip-flops for a MOD-100 counter?','7, because 2⁷ = 128 ≥ 100. As two BCD digits it needs 8.',1],
['Write a counter that works for any N.','Use a parameter N and width $clog2(N): if (q == N-1) q <= 0; else q <= q + 1;'],
['Design a MOD-10 counter whose output has 50% duty cycle.','Count 0 to 4 (MOD-5) and toggle one more flip-flop at each wrap. 5 × 2 = 10, high for 5 clocks and low for 5.',1]]},

{id:'lockout',u:4,t:'Counters with unused states and lockout',pg:'180–182, 186–188',
k:['A counter for a **custom sequence** leaves some states unused.','**Lockout**: the counter falls into an unused state and circles among unused states forever.','Cure: make every unused state lead **into the main loop** (self-starting counter).'],
eq:['Sequence 0 → 1 → 3 → 7 → 6 → 0 ;  2, 4, 5 → 0','T2 = Q2Q1\' + Q2Q0\' + Q2\'Q1Q0','T1 = Q1Q0\' + Q2\'Q1\'Q0','T0 = Q2\'Q1\'Q0\' + Q2Q0'],
mem:['In RTL: always write a **default** branch that goes to a legal state.','A circuit that can lock out is called "bushless" in your notes.'],
sim:{seq:1,rst:1,edge:'rising',in:[],out:[['q',3]],s0:0,next:(i,s)=>[1,3,0,7,0,0,0,6][s],f:(i,s)=>[s]},
tt:{h:['Present','Next','T2 T1 T0'],r:[['000','001','0 0 1'],['001','011','0 1 0'],['010','000','0 1 0'],['011','111','1 0 0'],['100','000','1 0 0'],['101','000','1 0 1'],['110','000','1 1 0'],['111','110','0 0 1']]},
code:{s:LIB.tff+`
module seq_counter(input clk, rst, output [2:0] q);
  wire n2, n1, n0, a, b, c, d, e, f, g, t2, t1, t0;
  not (n2, q[2]);
  not (n1, q[1]);
  not (n0, q[0]);
  and (a, q[2], n1);
  and (b, q[2], n0);
  and (c, n2, q[1], q[0]);
  or  (t2, a, b, c);
  and (d, q[1], n0);
  and (e, n2, n1, q[0]);
  or  (t1, d, e);
  and (f, n2, n1, n0);
  and (g, q[2], q[0]);
  or  (t0, f, g);
  tff f2(clk, rst, t2, q[2]);
  tff f1(clk, rst, t1, q[1]);
  tff f0(clk, rst, t0, q[0]);
endmodule
`,d:`module seq_counter(input clk, rst, output reg [2:0] q);
  wire [2:0] t;
  assign t[2] = (q[2] & ~q[1]) | (q[2] & ~q[0]) | (~q[2] & q[1] & q[0]);
  assign t[1] = (q[1] & ~q[0]) | (~q[2] & ~q[1] & q[0]);
  assign t[0] = (~q[2] & ~q[1] & ~q[0]) | (q[2] & q[0]);
  always @(posedge clk or posedge rst)
    if (rst) q <= 3'd0;
    else     q <= q ^ t;
endmodule
`,b:`module seq_counter(input clk, rst, output reg [2:0] q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 3'd0;
    else
      case (q)
        3'd0: q <= 3'd1;
        3'd1: q <= 3'd3;
        3'd3: q <= 3'd7;
        3'd7: q <= 3'd6;
        3'd6: q <= 3'd0;
        default: q <= 3'd0;      // unused states recover
      endcase
endmodule
`},
qa:[['Given a number sequence, how many flip-flops does its counter need?','Enough bits for the largest number, and enough to make each step unique. If a number repeats in the sequence, you need extra state bits.',1],
['What is a self-starting counter?','One that reaches its normal sequence from any state, including unused ones, within a few clocks.'],
['How can a chip enter an unused state if the logic never goes there?','Power-up without reset, noise, a radiation upset or a timing violation.']]},

{id:'freq-divider',u:4,t:'Frequency divider',pg:'185–186',
k:['Every toggling flip-flop **divides the clock by 2**.','A **MOD-N counter divides by N**.','1000 Hz clock: QA = 500 Hz, QB = 250 Hz.'],
eq:['fout = fin / 2ⁿ   (n flip-flops)','fout = fin / N   (MOD-N)'],
mem:['Even N: 50% duty cycle is easy. Odd N: needs both clock edges.','In real chips prefer a **clock enable** or a PLL over a home-made divided clock.'],
sim:{seq:1,rst:1,edge:'rising',in:[],out:[['div2',1],['div4',1]],s0:0,next:(i,s)=>(s+1)&3,f:(i,s)=>[s&1,s>>1]},
tt:{h:['Clock','div4 div2'],r:[['0','0 0'],['1','0 1'],['2','1 0'],['3','1 1'],['4','0 0']]},
code:{s:LIB.tff+`
module clk_div(input clk, rst, output div2, div4);
  tff a(clk, rst, 1'b1, div2);
  tff b(clk, rst, div2, div4);
endmodule
`,d:`module clk_div(input clk, rst, output div2, div4);
  reg  [1:0] c;
  wire [1:0] next;
  assign next = {c[1] ^ c[0], ~c[0]};
  assign {div4, div2} = c;
  always @(posedge clk or posedge rst)
    if (rst) c <= 2'b00;
    else     c <= next;
endmodule
`,b:`module clk_div(input clk, rst, output reg div2, div4);
  always @(posedge clk or posedge rst)
    if (rst) {div4, div2} <= 2'b00;
    else     {div4, div2} <= {div4, div2} + 2'd1;
endmodule
`},
qa:[['Design a divide-by-3 clock with 50% duty cycle.','Run a MOD-3 counter on the rising edge and make P = 1 for one of its three states. Copy P with a falling-edge flip-flop to get N, which is half a clock later. Output = P | N is high for 1.5 clocks out of 3.',1],
['Input 50 MHz, need 1 Hz with 50% duty. What do you count?','Toggle the output every 25,000,000 clocks. The counter needs 25 bits.'],
['Clock enable versus divided clock?','With an enable, all flip-flops stay on the original clock and update only when the enable pulse is 1. There is no new clock domain, so timing stays simple.']]},

{id:'ring-counter',u:4,t:'Ring counter',pg:'188–190',
k:['A shift register whose **last output feeds the first input**.','A **single 1 circulates**, so the outputs are one-hot.','Needs a **preset** to start at 1000.'],
eq:['MOD = n   (n flip-flops)','Unused states = 2ⁿ − n'],
mem:['No decoding logic needed: each output is already one state.','If the 1 is lost, it stays 0000 forever. Use preset or self-correcting logic.'],
sim:{seq:1,rst:1,edge:'rising',in:[],out:[['q',4]],s0:8,next:(i,s)=>((s&1)<<3)|(s>>1),f:(i,s)=>[s]},
tt:{h:['Clock','QA QB QC QD'],r:[['0','1 0 0 0'],['1','0 1 0 0'],['2','0 0 1 0'],['3','0 0 0 1'],['4','1 0 0 0']]},
code:{s:LIB.dff+`
module dff_pre(input clk, pre, d, output reg q);
  always @(posedge clk or posedge pre)
    if (pre) q <= 1'b1;
    else     q <= d;
endmodule

module ring4(input clk, rst, output [3:0] q);
  dff_pre fa(clk, rst, q[0], q[3]);    // preset to 1
  dff     fb(clk, rst, q[3], q[2]);
  dff     fc(clk, rst, q[2], q[1]);
  dff     fd(clk, rst, q[1], q[0]);
endmodule
`,d:`module ring4(input clk, rst, output reg [3:0] q);
  wire [3:0] next;
  assign next = {q[0], q[3:1]};
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b1000;
    else     q <= next;
endmodule
`,b:`module ring4(input clk, rst, output reg [3:0] q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b1000;
    else
      case (q)
        4'b1000: q <= 4'b0100;
        4'b0100: q <= 4'b0010;
        4'b0010: q <= 4'b0001;
        default: q <= 4'b1000;       // also self-correcting
      endcase
endmodule
`},
qa:[['Ring counter versus Johnson counter?','Ring: MOD n, one-hot, no decoding. Johnson: MOD 2n, one bit changes per step, needs 2-input gates to decode.',1],
['How do you make a 4-bit ring counter self-starting?','Feed the first stage with (QA + QB + QC)\' and not QD. Any wrong state clears out and returns to a single 1 in a few clocks.']]},

{id:'johnson-counter',u:4,t:'Johnson (twisted ring) counter',pg:'190–191',
k:['Like a ring counter, but the **inverted** last output feeds the first input.','Fills with 1s, then empties: **2n states** from n flip-flops.','Starts from 0000, so a simple clear is enough.'],
eq:['MOD = 2n','Unused states = 2ⁿ − 2n','D(first) = QD\''],
mem:['Only **one bit changes** per clock, so decoding is glitch-free.','4 flip-flops: ring = 4 states, Johnson = 8, binary = 16.'],
sim:{seq:1,rst:1,edge:'rising',in:[],out:[['q',4]],s0:0,next:(i,s)=>((1-(s&1))<<3)|(s>>1),f:(i,s)=>[s]},
tt:{h:['Clock','QA QB QC QD'],r:[['0','0 0 0 0'],['1','1 0 0 0'],['2','1 1 0 0'],['3','1 1 1 0'],['4','1 1 1 1'],['5','0 1 1 1'],['6','0 0 1 1'],['7','0 0 0 1'],['8','0 0 0 0']]},
code:{s:LIB.dff+`
module johnson4(input clk, rst, output [3:0] q);
  wire n;
  not (n, q[0]);
  dff fa(clk, rst, n,    q[3]);
  dff fb(clk, rst, q[3], q[2]);
  dff fc(clk, rst, q[2], q[1]);
  dff fd(clk, rst, q[1], q[0]);
endmodule
`,d:`module johnson4(input clk, rst, output reg [3:0] q);
  wire [3:0] next;
  assign next = {~q[0], q[3:1]};
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else     q <= next;
endmodule
`,b:`module johnson4(input clk, rst, output reg [3:0] q);
  always @(posedge clk or posedge rst)
    if (rst) q <= 4'b0000;
    else begin
      q    <= q >> 1;
      q[3] <= ~q[0];        // last assignment wins for bit 3
    end
endmodule
`},
qa:[['How many flip-flops for a MOD-10 Johnson counter? How many unused states?','5 flip-flops. 2⁵ − 10 = 22 unused states.',1],
['Decode the state 1100 of a 4-bit Johnson counter with a 2-input gate.','QB·QC\'. In the 8 valid states that pair occurs only at 1100.']]},

{id:'ram',u:5,t:'RAM: read, write, SRAM and DRAM',pg:'192–195',
k:['**RAM** reads and writes, and is **volatile**. ROM keeps data without power.','**2ᵏ × n**: k address lines, 2ᵏ words, n bits per word.','**SRAM**: latch-type cell (6T), fast, no refresh. **DRAM**: 1 transistor + 1 capacitor, dense, needs refresh.'],
eq:['Capacity = 2ᵏ × n bits','1K × 8 → 10 address lines, 8 data lines'],
mem:['Read/Write\' = 1 reads, 0 writes. Chip select = 0 puts the data bus in high impedance.','Access time: from a valid address to valid data.','SRAM for caches, DRAM for main memory.'],
sim:{seq:1,edge:'rising',in:[['we',1],['addr',2],['din',4]],out:[['dout',4]],s0:[0,0,0,0],init:{we:1,addr:2,din:9},warm:[0,1,2,3].map(a=>({we:1,addr:a,din:a*3})),next:(i,s)=>{s=[...s];if(i.we)s[i.addr]=i.din;return s},f:(i,s)=>[s[i.addr]]},
tt:{h:['Clock','we','Action'],r:[['↑','1','mem[addr] ← din'],['↑','0','no change'],['any','x','dout = mem[addr]']]},
code:{s:`module word(input clk, en, input [3:0] d, output reg [3:0] q);
  always @(posedge clk) if (en) q <= d;
endmodule

module ram4x4(input clk, we, input [1:0] addr, input [3:0] din,
              output [3:0] dout);
  wire [3:0] sel;                       // address decoder
  wire [3:0] q0, q1, q2, q3;
  wire a1n, a0n;
  not (a1n, addr[1]);
  not (a0n, addr[0]);
  and (sel[0], we, a1n,     a0n);
  and (sel[1], we, a1n,     addr[0]);
  and (sel[2], we, addr[1], a0n);
  and (sel[3], we, addr[1], addr[0]);
  word w0(clk, sel[0], din, q0);        // 4 words
  word w1(clk, sel[1], din, q1);
  word w2(clk, sel[2], din, q2);
  word w3(clk, sel[3], din, q3);
  assign dout = addr[1] ? (addr[0] ? q3 : q2)    // output mux
                        : (addr[0] ? q1 : q0);
endmodule
`,d:`module ram4x4(input clk, we, input [1:0] addr, input [3:0] din,
              output [3:0] dout);
  reg  [15:0] m;                        // 4 words side by side
  wire [15:0] mask = 16'h000F << (addr * 4);
  wire [15:0] next;
  assign next = we ? ((m & ~mask) | ({4{din}} & mask)) : m;
  assign dout = m[addr*4 +: 4];
  always @(posedge clk) m <= next;
endmodule
`,b:`module ram4x4(input clk, we, input [1:0] addr, input [3:0] din,
              output [3:0] dout);
  reg [3:0] mem [0:3];                  // 4 words of 4 bits
  always @(posedge clk)
    if (we) mem[addr] <= din;
  assign dout = mem[addr];              // asynchronous read
endmodule
`},
qa:[['SRAM versus DRAM?','SRAM: 6 transistors per bit, fast, no refresh, costly. DRAM: 1T1C, dense and cheap, slower, needs refresh because the capacitor leaks and reads are destructive.'],
['How many 1K × 4 chips for a 4K × 8 memory?','2 chips side by side for 8 bits, 4 rows for 4K: 8 chips and one 2:4 decoder.'],
['How do you code RAM so that an FPGA uses block RAM?','Register the read: always @(posedge clk) dout <= mem[addr]; Asynchronous read normally maps to LUT RAM.']]},

{id:'rom',u:5,t:'ROM types and logic using PROM',pg:'195–203',
k:['ROM is **non-volatile** and holds permanent programs.','**Masked**: fixed at the factory. **PROM**: programmed once by fuses. **EPROM**: erased by UV light, whole chip. **EEPROM**: erased electrically, in circuit.','A ROM is a **fixed AND array (decoder) + programmable OR array**.'],
eq:['2ᵏ × n ROM = any n functions of k variables','Notes example: output = (3-bit input)²','S0 = Σm(1,3,5,7), S1 = 0, S2 = Σm(2,6)','S3 = Σm(3,5), S4 = Σm(4,5,7), S5 = Σm(6,7)'],
mem:['No K-map needed: just store the truth table.','Trick: S0 = B0 and S1 = 0, so an 8 × 4 ROM is enough for squares.'],
sim:{in:[['a',3]],out:[['s',6]],f:i=>[i.a*i.a],init:{a:5}},
code:{s:`module dec3to8(input [2:0] a, output [7:0] m);
  assign m = 8'b1 << a;
endmodule

module square_rom(input [2:0] a, output [5:0] s);
  wire [7:0] m;
  dec3to8 d(a, m);                     // fixed AND array
  or (s[0], m[1], m[3], m[5], m[7]);   // programmed OR array
  assign s[1] = 1'b0;
  or (s[2], m[2], m[6]);
  or (s[3], m[3], m[5]);
  or (s[4], m[4], m[5], m[7]);
  or (s[5], m[6], m[7]);
endmodule
`,d:`module square_rom(input [2:0] a, output [5:0] s);
  assign s[0] = a[0];
  assign s[1] = 1'b0;
  assign s[2] = a[1] & ~a[0];
  assign s[3] = a[0] & (a[2] ^ a[1]);
  assign s[4] = a[2] & (~a[1] | a[0]);
  assign s[5] = a[2] & a[1];
endmodule
`,b:`module square_rom(input [2:0] a, output reg [5:0] s);
  always @(*)
    case (a)
      3'd0: s = 6'd0;
      3'd1: s = 6'd1;
      3'd2: s = 6'd4;
      3'd3: s = 6'd9;
      3'd4: s = 6'd16;
      3'd5: s = 6'd25;
      3'd6: s = 6'd36;
      3'd7: s = 6'd49;
    endcase
endmodule
`},
qa:[['What ROM size implements a full adder?','3 inputs and 2 outputs: 8 × 2 = 16 bits.'],
['How do you load a large ROM in Verilog?','Declare reg [7:0] mem [0:255]; and use initial $readmemh("data.hex", mem);'],
['EPROM versus EEPROM versus Flash?','EPROM: UV light, erases everything, out of the socket. EEPROM: electrical, byte by byte. Flash: electrical, block by block, denser and cheaper.']]},

{id:'pla',u:5,t:'Programmable logic array (PLA)',pg:'204–207',
k:['**Both** the AND array and the OR array are **programmable**.','Only the needed product terms are made, and outputs can **share** them.','Size = inputs × product terms × outputs.'],
eq:['F1 = Σm(3,5,7) = AC + BC','F2 = Σm(4,5,7) = AB\' + AC','Shared term: AC → 3 product terms, not 4'],
mem:['Simplify for **common terms** across outputs, not only for each output alone.','Program table: 1 = true, 0 = complement, – = not used.'],
sim:{in:[['a',1],['b',1],['c',1]],out:[['f1',1],['f2',1]],f:i=>{const m=i.a*4+i.b*2+i.c;return[+[3,5,7].includes(m),+[4,5,7].includes(m)]},init:{a:1,b:0,c:1}},
code:{s:`module pla(input a, b, c, output f1, f2);
  wire bn, p1, p2, p3;
  not (bn, b);
  and (p1, a, c);        // AND plane
  and (p2, b, c);
  and (p3, a, bn);
  or  (f1, p1, p2);      // OR plane, p1 is shared
  or  (f2, p1, p3);
endmodule
`,d:`module pla(input a, b, c, output f1, f2);
  wire p1 = a & c;
  assign f1 = p1 | (b & c);
  assign f2 = p1 | (a & ~b);
endmodule
`,b:`module pla(input a, b, c, output reg f1, f2);
  always @(*)
    case ({a, b, c})
      3'd3:       {f1, f2} = 2'b10;
      3'd4:       {f1, f2} = 2'b01;
      3'd5, 3'd7: {f1, f2} = 2'b11;
      default:    {f1, f2} = 2'b00;
    endcase
endmodule
`},
qa:[['Compare PROM, PLA and PAL.','PROM: AND fixed, OR programmable, makes all minterms. PLA: both programmable, most flexible, slowest and costliest. PAL: AND programmable, OR fixed, cheap and fast.'],
['When is a PLA better than a PROM?','When there are many inputs but few product terms. A PROM doubles in size with every extra input.']]},

{id:'pal',u:5,t:'Programmable array logic (PAL)',pg:'207–212',
k:['**Programmable AND**, **fixed OR**.','Each output has its own fixed number of product terms, so terms **cannot be shared**.','An output can be **fed back** as an input to build longer functions.'],
eq:['A = Σm(1,2,4,6) = XZ\' + X\'Y\'Z + YZ\'','B = Σm(0,1,6,7) = X\'Y\' + XY','C = Σm(2,6) = YZ\'','D = Σm(1,2,3,5,7) = Z + X\'Y'],
mem:['A term used by two outputs must be programmed twice.','Unused AND gate: leave all fuses intact, X·X\' = 0.','FPGA: logic in lookup tables (LUTs), not in AND-OR arrays.'],
sim:{in:[['x',1],['y',1],['z',1]],out:[['a',1],['b',1],['c',1],['d',1]],f:i=>{const m=i.x*4+i.y*2+i.z,h=l=>+l.includes(m);return[h([1,2,4,6]),h([0,1,6,7]),h([2,6]),h([1,2,3,5,7])]},init:{x:1,y:1,z:0}},
code:{s:`module pal(input x, y, z, output a, b, c, d);
  wire xn, yn, zn, p1, p2, p3, p4, p5, p6;
  not (xn, x);
  not (yn, y);
  not (zn, z);
  and (p1, x, zn);
  and (p2, xn, yn, z);
  and (p3, y, zn);
  or  (a, p1, p2, p3);
  and (p4, xn, yn);
  and (p5, x, y);
  or  (b, p4, p5);
  and (c, y, zn);          // YZ' made again: no sharing in a PAL
  and (p6, xn, y);
  or  (d, z, p6);
endmodule
`,d:`module pal(input x, y, z, output a, b, c, d);
  assign a = (x & ~z) | (~x & ~y & z) | (y & ~z);
  assign b = ~(x ^ y);
  assign c = y & ~z;
  assign d = z | (~x & y);
endmodule
`,b:`module pal(input x, y, z, output reg a, b, c, d);
  always @(*)
    case ({x, y, z})       //         abcd
      3'd0: {a, b, c, d} = 4'b0100;
      3'd1: {a, b, c, d} = 4'b1101;
      3'd2: {a, b, c, d} = 4'b1011;
      3'd3: {a, b, c, d} = 4'b0001;
      3'd4: {a, b, c, d} = 4'b1000;
      3'd5: {a, b, c, d} = 4'b0001;
      3'd6: {a, b, c, d} = 4'b1110;
      3'd7: {a, b, c, d} = 4'b0101;
    endcase
endmodule
`},
qa:[['Why is a PAL faster than a PLA?','It has one programmable plane, not two. Programmable connections add delay.'],
['CPLD versus FPGA?','CPLD: a few large AND-OR blocks, predictable delay, non-volatile. FPGA: many small LUTs with flip-flops, block RAM and DSP blocks, usually configured at power-up.']]},

{id:'hamming-encoder',u:5,t:'Parity and Hamming code encoder',pg:'213–215',
k:['**Parity bit**: detects a single error but cannot say where it is.','**Hamming code**: several parity bits, each covering a different group, so the wrong bit can be **located and corrected**.','Parity bits sit at positions **1, 2, 4, 8**. Data fills the rest.'],
eq:['2ᵖ ≥ n + p + 1','n = 8 → p = 4 → 12-bit code','P1 = 3⊕5⊕7⊕9⊕11      P2 = 3⊕6⊕7⊕10⊕11','P4 = 5⊕6⊕7⊕12          P8 = 9⊕10⊕11⊕12'],
mem:['Parity bit P covers every position whose binary number contains that bit.','Even parity uses XOR, odd parity uses XNOR.','Notes example: 11000100 → 001110010100.'],
sim:{in:[['d',8]],out:[['h',12]],f:i=>[ham(i.d)],init:{d:196}},
tt:{h:['Position','1','2','3','4','5','6','7','8','9','10','11','12'],r:[['Holds','P1','P2','D','P4','D','D','D','P8','D','D','D','D'],['Example','0','0','1','1','1','0','0','1','0','1','0','0']]},
code:{s:`module hamming_enc(input [7:0] d, output [1:12] h);   // d[7] is sent first
  buf (h[3],  d[7]);
  buf (h[5],  d[6]);
  buf (h[6],  d[5]);
  buf (h[7],  d[4]);
  buf (h[9],  d[3]);
  buf (h[10], d[2]);
  buf (h[11], d[1]);
  buf (h[12], d[0]);
  xor (h[1], d[7], d[6], d[4], d[3], d[1]);
  xor (h[2], d[7], d[5], d[4], d[2], d[1]);
  xor (h[4], d[6], d[5], d[4], d[0]);
  xor (h[8], d[3], d[2], d[1], d[0]);
endmodule
`,d:`module hamming_enc(input [7:0] d, output [1:12] h);
  wire p1 = d[7] ^ d[6] ^ d[4] ^ d[3] ^ d[1];
  wire p2 = d[7] ^ d[5] ^ d[4] ^ d[2] ^ d[1];
  wire p4 = d[6] ^ d[5] ^ d[4] ^ d[0];
  wire p8 = ^d[3:0];
  assign h = {p1, p2, d[7], p4, d[6:4], p8, d[3:0]};
endmodule
`,b:`module hamming_enc(input [7:0] d, output reg [1:12] h);
  integer i, j;
  always @(*) begin
    h = {2'b00, d[7], 1'b0, d[6:4], 1'b0, d[3:0]};
    for (i = 1; i <= 8; i = i * 2)          // parity positions
      for (j = i + 1; j <= 12; j = j + 1)
        if (j & i) h[i] = h[i] ^ h[j];
  end
endmodule
`},
qa:[['How many parity bits for 16 and for 32 data bits?','16 → 5 (2⁵ = 32 ≥ 22). 32 → 6 (2⁶ = 64 ≥ 39).'],
['Write an even parity generator for 8 bits in one line.','assign p = ^d; The reduction XOR is 1 when d has an odd number of 1s.'],
['Why can a single parity bit miss errors?','If two bits flip, the number of 1s stays even (or odd) and the check passes.']]},

{id:'hamming-decoder',u:5,t:'Hamming error correction and SEC-DED',pg:'215–217',
k:['The receiver recalculates every parity group. The result, the **syndrome C**, is the **position of the wrong bit**.','**C = 0** means no error. Otherwise flip bit number C.','One more overall parity bit gives **single error correction, double error detection (SEC-DED)**.'],
eq:['C = C8 C4 C2 C1','C1 = 1⊕3⊕5⊕7⊕9⊕11 , and so on','Notes example: 000110010100 → C = 0011 → bit 3 is wrong'],
mem:['C = 0, P = 0: no error.   C ≠ 0, P = 1: single error, fix it.','C ≠ 0, P = 0: double error, detect only.   C = 0, P = 1: only the overall parity bit is wrong.','Without the extra bit, a double error is "corrected" wrongly.'],
sim:{in:[['r',12]],out:[['c',4],['fixed',12]],ok:i=>syn(i.r)<13,okt:'this pattern has more than one error',f:i=>{const c=syn(i.r);return[c,c?i.r^(1<<(12-c)):i.r]},init:{r:404}},
tt:{h:['C','Overall P','Meaning'],r:[['0','0','No error'],['not 0','1','Single error, corrected'],['not 0','0','Double error, detected'],['0','1','Error in the extra parity bit']]},
code:{s:`module hamming_dec(input [1:12] r, output [3:0] c, output [1:12] fixed);
  wire [15:0] m;
  xor (c[0], r[1], r[3],  r[5],  r[7], r[9], r[11]);
  xor (c[1], r[2], r[3],  r[6],  r[7], r[10], r[11]);
  xor (c[2], r[4], r[5],  r[6],  r[7], r[12]);
  xor (c[3], r[8], r[9],  r[10], r[11], r[12]);
  assign m = 16'b1 << c;                      // 4:16 decoder
  genvar i;
  generate
    for (i = 1; i <= 12; i = i + 1) begin : fix
      xor (fixed[i], r[i], m[i]);
    end
  endgenerate
endmodule
`,d:`module hamming_dec(input [1:12] r, output [3:0] c, output [1:12] fixed);
  assign c[0] = r[1] ^ r[3] ^ r[5]  ^ r[7]  ^ r[9]  ^ r[11];
  assign c[1] = r[2] ^ r[3] ^ r[6]  ^ r[7]  ^ r[10] ^ r[11];
  assign c[2] = r[4] ^ r[5] ^ r[6]  ^ r[7]  ^ r[12];
  assign c[3] = r[8] ^ r[9] ^ r[10] ^ r[11] ^ r[12];
  assign fixed = r ^ ((c == 0) ? 12'd0 : (12'h800 >> (c - 4'd1)));
endmodule
`,b:`module hamming_dec(input [1:12] r, output reg [3:0] c,
                   output reg [1:12] fixed);
  integer i;
  always @(*) begin
    c = 4'd0;
    for (i = 1; i <= 12; i = i + 1)
      if (r[i]) c = c ^ i[3:0];      // XOR the positions of all 1s
    fixed = r;
    if (c >= 1 && c <= 12) fixed[c] = ~r[c];
  end
endmodule
`},
qa:[['What does SEC-DED mean and where is it used?','Single error correction, double error detection. Used in ECC memory, caches and server RAM. 64 data bits need 8 check bits (72-bit words).'],
['What is Hamming distance, and what distance is needed to correct t errors?','The number of bit positions in which two codewords differ. Detecting t errors needs distance t + 1, correcting t errors needs 2t + 1.'],
['Bits 3 and 5 both flip. What does a plain Hamming decoder do?','Syndrome = 3 ⊕ 5 = 6, so it flips bit 6 and leaves three wrong bits. The extra overall parity bit catches this case.']]}
);
function syn(r){let c=0;for(let p=1;p<=12;p++)if(r>>(12-p)&1)c^=p;return c}
function ham(d){let r=0;[3,5,6,7,9,10,11,12].forEach((p,n)=>{if(d>>(7-n)&1)r|=1<<(12-p)});let c=syn(r);for(const p of[1,2,4,8])if(c&p)r|=1<<(12-p);return r}
