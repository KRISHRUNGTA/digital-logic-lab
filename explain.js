/* Line-by-line explanations for the Code tab.
   IDEA: why each version is written the way it is.   GATE: the reason for a gate or block, by topic and its output wire.
   LINES: "code => why", one statement per line.      KEYS: meaning of keywords and symbols. */
const IDEA={
'half-adder':{s:'The circuit has two gates, so the code has two gates. You are drawing the logic diagram in text.',d:'You write the two Boolean equations and let the tool choose the gates.',b:'You describe the result inside an always block. For such a small circuit it looks almost like dataflow; the difference is **how** it is written, not what hardware you get.'},
'full-adder':{s:'It reuses the half adder two times, exactly like the figure on PDF page 84. Reusing tested blocks is the main idea of structural design.',d:'Two equations straight from the K-maps.',b:'You only say "add three bits". The tool knows how to build an adder, so this is the shortest and the safest version.'},
'parallel-adder':{s:'Four full adders in a row. The wires c1, c2, c3 are the carry chain, so you can **see** the ripple in the code.',d:'The + operator describes the entire adder. The tool picks a good adder type for your speed target.',b:'A loop repeats the full adder equations for every bit. It shows how a loop turns into repeated hardware.'},
'half-subtractor':{s:'Same as a half adder with one extra inverter on A.',d:'Two equations from the truth table.',b:'A case statement copies the truth table row by row. This is handy when you have a table and no equation.'},
'full-subtractor':{s:'Two half subtractors and one OR gate, as in PDF page 88.',d:'Equations from the K-maps.',b:'Written as plain subtraction. A 2-bit result keeps the borrow.'},
'adder-subtractor':{s:'Four XOR gates choose B or B\', then a normal adder chain follows. M is also the first carry.',d:'The same idea in two lines: prepare the second operand, then add.',b:'Here we state the choice openly: if M is 1 subtract, else add. The tool can share one adder for both.'},
'carry-look-ahead':{s:'Every AND and OR of the carry equations is written as a gate. It is long, but it guarantees the look-ahead structure in the source.',d:'The expanded carry equations. Notice that c2, c3 and c4 use only p, g and c0, **never** another carry.',b:'The short recursive form. It gives the correct result, but whether it becomes fast look-ahead logic is up to the synthesis tool.'},
'bcd-adder':{s:'Follows PDF page 95: first adder, detection gates, second adder that adds 0110.',d:'One line per block of the diagram: add, detect, correct.',b:'Reads like the rule in words: add, and if the result is above 9, add 6 and raise the carry.'},
'incrementer':{s:'A chain of half adders. The first one receives the constant 1.',d:'Each bit flips when all lower bits are 1. The reduction AND (&) checks this.',b:'Simply a + 1.'},
'multiplier':{s:'Four AND gates make the partial products, two half adders sum them, as on PDF page 96.',d:'Each partial product is A or 0. The second one is moved one place to the left.',b:'The * operator. FPGA tools map bigger ones to DSP blocks.'},
'comparator':{s:'The three equations of PDF page 99 as gates. x1 and x0 are used in all three outputs.',d:'Uses the compare operators. lt is what remains when the other two are false.',b:'An if / else-if chain. All outputs first get a default value, so no latch can appear.'},
'decoder':{s:'Two 2:4 decoders make one 3:8 decoder. The top address bit decides which one is enabled.',d:'A single 1 is shifted to the position given by a.',b:'All outputs are cleared first, then the case sets the one that was addressed.'},
'seven-segment':{s:'Common product terms are built once (p to x) and shared by several segments. This saves gates.',d:'One equation per segment, directly from the K-maps.',b:'A lookup table. It is the version people use in practice, because you can check it against the picture of each digit.'},
'encoder':{s:'Three OR gates, one for each output bit.',d:'The same ORs written as equations.',b:'Lists the eight legal one-hot inputs. Everything else falls into default.'},
'priority-encoder':{s:'The simplified K-map equations as gates.',d:'Nested ?: operators are checked from left to right, so D3 is tested first and wins.',b:'casez lets us write "don\'t care" bits with ?, so the code looks like the truth table in the notes.'},
'mux':{s:'A 2:1 mux is built from gates, then three of them form a tree. This is how large muxes are made.',d:'The ?: operator **is** a 2:1 mux. Nesting it gives a 4:1 mux.',b:'case (s) reads: "look at s and connect the matching input".'},
'demux':{s:'Four AND gates. Each one opens for one select code.',d:'Put the data bit at position 0 and shift it to the selected position.',b:'Clear all outputs, then write the data to the selected one.'},
'sr-latch':{s:'The real circuit: two input NANDs and two cross-coupled NANDs. The loop q → qn → q is the memory.',d:'q appears on both sides of the assign. This feedback is what makes it remember.',b:'When en is 0, or s and r are both 0, q is not assigned. Verilog then keeps the old value, so a latch is created on purpose.'},
'd-latch':{s:'The gated SR latch with an inverter, so S and R are always opposite.',d:'A 2:1 mux with its output fed back.',b:'An if without else. In a combinational block that means "otherwise keep the old value", which is a latch.'},
'sr-ff':{s:'A D flip-flop with a few gates in front that compute S + R\'Q.',d:'The next value d is an equation. Only the storage needs a clocked always block.',b:'The characteristic table written as a case, checked once per clock edge.'},
'd-ff':{s:'Two latches with opposite clocks: master and slave.',d:'The same two latches as feedback equations. Good for understanding, but not how you code real designs.',b:'The standard way. Every synthesis tool recognises this pattern and uses a flip-flop from its library.'},
'jk-ff':{s:'Gates form JQ\' + K\'Q and feed a D flip-flop.',d:'The characteristic equation as an assign, plus the clocked storage.',b:'The four rows of the JK table: hold, reset, set, toggle.'},
'master-slave-jk':{s:'Two SR latches with opposite clocks, as on PDF page 133. The small delay #1 stands for real gate delay; without it the simulation could race.',d:'Both latches as feedback equations. y is the master, q the slave.',b:'Two clocked blocks: the master stores at the rising edge, the slave copies at the falling edge. This models normal use; it does not model 1s catching.'},
't-ff':{s:'One XOR in front of a D flip-flop.',d:'Next value = t XOR q.',b:'"If T is 1, flip". If T is 0 nothing is written, so the flip-flop holds.'},
'ff-conversion':{s:'The conversion logic S = JQ\', R = KQ is put in front of an existing SR flip-flop.',d:'First the two conversion equations, then the SR characteristic equation.',b:'Set only when Q is 0 and J is 1, reset only when Q is 1 and K is 1.'},
'moore-fsm':{s:'The circuit from PDF page 147: gates for TA and TB, two T flip-flops, output from QA.',d:'Next-state equations plus a state register.',b:'The recommended 3-block style: register, next state, output. Names such as A, B, C make it readable.'},
'mealy-fsm':{s:'K-map equations for DA and DB in front of two D flip-flops.',d:'The same equations with assign.',b:'Each state is one line of the state table. The output y is set inside the state **and** depends on x, which makes it a Mealy machine.'},
'state-reduction':{s:'The four remaining states need two flip-flops. The gates come from the K-maps.',d:'Both next-state bits are packed into one assign.',b:'One line per state: where to go and what to output.'},
'hazards':{s:'Three AND gates and an OR. The third AND is logically extra and only removes the glitch.',d:'The equation with the redundant term.',b:'Lists the minterms where t is 1. Note: here **you do not control** the gates, so this form gives no guarantee against hazards.'},
'siso-sipo':{s:'Four D flip-flops in a chain, exactly like the figure.',d:'The next word is built by joining the new bit with the upper three old bits.',b:'A loop copies each bit from its neighbour. It works because <= reads all old values first.'},
'pipo':{s:'Four muxes and four flip-flops, made with instance arrays.',d:'One mux equation and one register.',b:'"If load, take d". No else is needed, because a clocked register holds by itself.'},
'piso':{s:'Each stage gets a 2:1 mux that chooses between load and shift.',d:'One line chooses the shifted word or the new word.',b:'An if chain: reset, shift or load.'},
'universal-shift':{s:'Four 4:1 muxes and four flip-flops, as on PDF page 164.',d:'Chained ?: operators choose one of four next words.',b:'A case with one line per operation. It matches the function table directly.'},
'serial-adder':{s:'The block diagram of PDF page 165: two shift registers, one full adder, one carry flip-flop.',d:'Sum and carry are equations; all nine bits are updated in one line.',b:'Load or step. In each step one bit pair is added and everything shifts right.'},
'ripple-counter':{s:'Three toggle flip-flops. The output of each is the clock of the next.',d:'Each bit has its own always block, because each has its **own clock**.',b:'A generate loop makes one always block per stage.'},
'decade-counter':{s:'A ripple counter plus one AND gate that clears it at 1010.',d:'Same structure, with the clear signal as an equation.',b:'The way you should write it in practice: synchronous, compare with 9 and return to 0.'},
'sync-updown':{s:'T flip-flops with the toggle logic in front. All share one clock.',d:'t tells which bits must flip, and q ^ t flips them.',b:'Add 1 or subtract 1. The tool derives the toggle logic.'},
'mod-n':{s:'The JK design from PDF page 177. Only one AND and one NOT are needed.',d:'Next value: 0 after 4, otherwise plus 1.',b:'The limit N is a parameter, so the same code can become another modulus (up to 8 with 3 bits).'},
'lockout':{s:'The K-map equations for T2, T1, T0 from PDF page 181 as gates.',d:'The same equations, then q ^ t.',b:'The sequence is written as a table. default catches the unused states 2, 4 and 5.'},
'freq-divider':{s:'Two T flip-flops. The second toggles only when the first is 1.',d:'A 2-bit counter written as equations.',b:'Two output bits used as a counter. Bit 0 is clk/2, bit 1 is clk/4.'},
'ring-counter':{s:'Four flip-flops in a loop. The first one is preset to 1 at reset.',d:'Rotate right: the last bit moves to the front.',b:'Lists the four legal states. Any other state goes back to 1000.'},
'johnson-counter':{s:'A ring of four flip-flops with one inverter in the feedback.',d:'Rotate right, but invert the bit that returns.',b:'Shift right, then overwrite the top bit with the inverted last bit.'},
'ram':{s:'Shows what is inside: an address decoder, four word registers and an output mux.',d:'The memory is one long 16-bit vector. A mask selects the word to change.',b:'A real memory array. This is the form that tools recognise as RAM.'},
'rom':{s:'A decoder gives the minterms and OR gates join them, the same as the PROM figure on PDF page 203.',d:'Simplified equations. No ROM remains, only gates.',b:'A lookup table: address in, stored value out.'},
'pla':{s:'AND plane first, OR plane second. p1 is used by both outputs.',d:'The shared term gets its own name, then two equations use it.',b:'The truth table for both outputs, with only the non-zero rows listed.'},
'pal':{s:'Each output has its own AND terms. YZ\' is built twice on purpose, as in a real PAL.',d:'Four simplified equations.',b:'The complete truth table, one line per input combination.'},
'hamming-encoder':{s:'Buffers place the data bits, XOR gates make the parity bits.',d:'Four parity equations, then all bits are joined in the right order.',b:'Uses the rule itself: parity position i covers every position j whose binary number contains i.'},
'hamming-decoder':{s:'XOR gates make the syndrome, a decoder finds the position, and one XOR per bit repairs it.',d:'Syndrome equations, then a single 1 is shifted to the wrong position.',b:'A neat trick: XOR together the position numbers of all 1s. For a valid word the result is 0.'}};

const GATE={
'half-adder':{sum:'1 when the inputs differ.',carry:'1 only when both inputs are 1.'},
'full-adder':{sum:'1 when the two bits differ.',carry:'1 only when both bits are 1.',h1:'First step: add a and b.',h2:'Second step: add the first sum and the incoming carry.',cout:'A carry from either half adder is the final carry.'},
'parallel-adder':{f0:'Lowest bit. It takes the external carry.',f1:'Its carry input is c1 from the stage before.',f2:'Its carry input is c2.',f3:'Highest bit. Its carry out is the carry of the whole adder.'},
'half-subtractor':{an:'The borrow equation needs A\'.',diff:'Same as the sum of a half adder.',borrow:'0 − 1 is the only case that borrows.'},
'full-subtractor':{an:'The borrow equation needs A\'.',diff:'1 when the bits differ.',borrow:'Borrow only for 0 − 1.',h1:'First step: a − b.',h2:'Second step: that result − bin.',bout:'A borrow in either step is a borrow for the next column.'},
'adder-subtractor':{x:'M = 0 passes b unchanged, M = 1 inverts it.',f0:'m is the first carry. In subtract mode this is the "+ 1" of 2\'s complement.',f1:'Next bit, using carry c1.',f2:'Next bit, using carry c2.',f3:'Highest bit. cout = 1 in subtract mode means no borrow.'},
'carry-look-ahead':{p:'Propagate: this bit passes a carry on.',g:'Generate: this bit creates a carry.',t0:'c0 passes through bit 0.',c1:'Created in bit 0, or passed through it.',t1:'Created in bit 0 and passed by bit 1.',t2:'c0 passes through bits 0 and 1.',c2:'All ways in which a carry can reach bit 2.',t3:'Created in bit 1, passed by bit 2.',t4:'Created in bit 0, passed by bits 1 and 2.',t5:'c0 passes through bits 0, 1 and 2.',c3:'All ways in which a carry can reach bit 3.',t6:'Created in bit 2, passed by bit 3.',t7:'Created in bit 1, passed by bits 2 and 3.',t8:'Created in bit 0, passed by bits 1, 2 and 3.',t9:'c0 passes through all four bits.',c4:'The final carry.',s:'Sum = P XOR carry, for each bit.'},
'bcd-adder':{first:'Normal binary addition of the two digits.',t1:'Detects 12 to 15.',t2:'Detects 10, 11, 14 and 15.',cout:'1 if the sum is above 9. k covers 16 to 19.',fix:'Adds 0110 when cout = 1 and 0000 otherwise. Its own carry is not needed.',f0:'Bit 0 of the 4-bit adder.',f1:'Bit 1.',f2:'Bit 2.',f3:'Bit 3.'},
'incrementer':{sum:'Flips the bit when a carry arrives.',carry:'The carry goes on only if this bit was 1.',h0:'The constant 1\'b1 is the "+ 1".',h1:'Adds the carry from bit 0.',h2:'Adds the carry from bit 1.',h3:'Highest bit.'},
'multiplier':{'p[0]':'Column 0 has only this product.',t1:'First product of column 1.',t2:'Second product of column 1.',t3:'The product of column 2.',h1:'Adds column 1.',h2:'Adds column 2 and the carry. Its carry is the top product bit.',sum:'XOR part of the half adder.',carry:'AND part of the half adder.'},
'comparator':{x1:'1 if the upper bits are equal.',x0:'1 if the lower bits are equal.',na1:'Inverted input for the equations below.',na0:'Inverted input.',nb1:'Inverted input.',nb0:'Inverted input.',eq:'Equal only if both bit pairs match.',g1:'The upper bit alone decides: a is greater.',g0:'Upper bits equal, lower bit of a is greater.',gt:'Either way makes a greater.',l1:'The upper bit alone decides: a is smaller.',l0:'Upper bits equal, lower bit of a is smaller.',lt:'Either way makes a smaller.'},
'decoder':{n1:'Inverted address bit.',n0:'Inverted address bit.','y[0]':'Opens for code 00.','y[1]':'Opens for code 01.','y[2]':'Opens for code 10.','y[3]':'Opens for code 11.',n2:'Needed to detect a[2] = 0.',e0:'Enables the lower decoder when a[2] = 0.',e1:'Enables the upper decoder when a[2] = 1.',d0:'Makes outputs 0 to 3.',d1:'Makes outputs 4 to 7.'},
'seven-segment':{n2:'B2\'.',n1:'B1\'.',n0:'B0\'.',p:'Term B2B0.',q:'Term B2\'B0\', used by a, d and e.',r:'Term B1\'B0\', used by b and f.',s:'Term B1B0.',t:'Term B2\'B1.',u:'Term B1B0\', used by d, e and g.',v:'Term B2B1\'B0.',w:'Term B2B1\', used by f and g.',x:'Term B2B0\'.','seg[6]':'Segment a.','seg[5]':'Segment b.','seg[4]':'Segment c.','seg[3]':'Segment d.','seg[2]':'Segment e.','seg[1]':'Segment f.','seg[0]':'Segment g.'},
'encoder':{'y[2]':'Inputs 4 to 7 have a 1 in the top bit of their number.','y[1]':'Inputs 2, 3, 6, 7 have a 1 in the middle bit.','y[0]':'The odd-numbered inputs.'},
'priority-encoder':{n2:'d[1] may count only when d[2] is 0.',t:'d[1] is active and d[2] is not.','y[1]':'The answer is 2 or 3.','y[0]':'The answer is 1 or 3.',v:'Valid: at least one input is active.'},
'mux':{ns:'Needed for the path that opens at s = 0.',t0:'Passes a when s = 0.',t1:'Passes b when s = 1.',y:'Only one path is open, so OR just joins them.',m0:'Picks between d[0] and d[1].',m1:'Picks between d[2] and d[3].',m2:'The high select bit picks the final result.'},
'demux':{n1:'Inverted select bit.',n0:'Inverted select bit.','y[0]':'Gets the data when s = 00.','y[1]':'Gets the data when s = 01.','y[2]':'Gets the data when s = 10.','y[3]':'Gets the data when s = 11.'},
'sr-latch':{sn:'Active-low set. It can go to 0 only while en = 1.',rn:'Active-low reset. It can go to 0 only while en = 1.',q:'Uses qn, which uses q. This loop stores the bit.',qn:'The other half of the loop.'},
'd-latch':{dn:'R must be the opposite of S.',sn:'Low when we must store 1.',rn:'Low when we must store 0.',q:'Half of the storage loop.',qn:'The other half of the loop.'},
'sr-ff':{rn:'The equation needs R\'.',h:'Hold term: keep the old 1 unless reset.',d:'Next value: set, or hold.',f:'Stores d at the clock edge.',qn:'The complement output.'},
'd-ff':{clkn:'The master must be open when the clock is low.',master:'Follows d while clk = 0.',slave:'Shows the stored value while clk = 1.',qn:'The complement output.'},
'jk-ff':{qn:'Complement output, also fed back into the logic.',kn:'The equation needs K\'.',a:'Set part: J while Q is 0.',b:'Hold part: Q stays 1 unless K = 1.',d:'The next value.',f:'Stores d at the clock edge.'},
'master-slave-jk':{clkn:'The slave works on the opposite clock level.',qn:'Complement of the final output.',yn:'The slave needs Y and Y\'.',s:'Set the master only if Q is 0.',r:'Reset the master only if Q is 1.',master:'Listens while clk = 1.',slave:'Copies y while clk = 0.'},
't-ff':{d:'T = 1 gives the opposite of q, T = 0 gives q.',f:'Stores d at the clock edge.',qn:'The complement output.'},
'ff-conversion':{qn:'S needs Q\'.',s:'Set only when Q is 0, so S and R are never both 1.',r:'Reset only when Q is 1.',f:'The SR flip-flop that we already have.'},
'moore-fsm':{t0:'In state c with x = 1, bit A must change.',ta:'Toggle bit A in state b, or in state c when x = 1.',tb:'Toggle bit B in states a and b.',fa:'Stores the high state bit QA.',fb:'Stores the low state bit QB.',y:'Moore output: taken from the state only. y = 1 in state c.'},
'mealy-fsm':{xn:'Inverted input.',bn:'Inverted state bit.',t1:'From S1 or S3, a 0 leads to S2.',t2:'From S2, a 1 leads to S3.',da:'Next value of the high state bit.',fa:'Stores the high state bit.',fb:'The low state bit is simply the last input.',y:'In S3 and x = 1: pattern found. x is in this gate, so it is a Mealy output.'},
'state-reduction':{an:'Inverted state bit.',bn:'Inverted state bit.',xn:'Inverted input.',ab:'1 in states b and c.',da:'Next value of bit A.',db:'Next value of bit B.',fa:'Stores bit A.',fb:'Stores bit B.',y0:'State b with x = 0.',y1:'State c with x = 1.',y:'Output is 1 in either case.'},
'hazards':{xn:'This inverter causes the unequal delay.',yn:'Inverted input.',p:'First group of the K-map.',q:'Second group of the K-map.',r:'Bridges the two groups. It stays 1 while x changes.',t:'Joins the three groups.'},
'siso-sipo':{fa:'The new bit enters here (QA).',fb:'Takes the old QA.',fc:'Takes the old QB.',fd:'Takes the old QC.',sout:'A buffer only copies the last bit to the serial output.'},
'pipo':{m:'Four muxes. With load = 0 each passes q back, so the value holds.',f:'Four flip-flops, one for each bit.'},
'piso':{ns:'Opens the load path at s = 0.',t0:'Load path.',t1:'Shift path.',y:'Joins both paths.',m3:'First stage. While shifting, a 0 enters.',m2:'x[2] when loading, q[3] when shifting.',m1:'x[1] when loading, q[2] when shifting.',m0:'x[0] when loading, q[1] when shifting.',f3:'Stores QA.',f2:'Stores QB.',f1:'Stores QC.',f0:'Stores QD.',sout:'The last stage is the serial output.'},
'universal-shift':{m3:'Right shift takes sr here, because bit 3 has no left neighbour.',m2:'Neighbours are q[3] and q[1].',m1:'Neighbours are q[2] and q[0].',m0:'Left shift takes sl here, because bit 0 has no right neighbour.',f3:'Stores bit 3.',f2:'Stores bit 2.',f1:'Stores bit 1.',f0:'Stores bit 0.'},
'serial-adder':{f:'Four flip-flops for the register.',ra:'Register A. The sum bit s enters it, so it ends up holding the result.',rb:'Register B. Zeros enter, so it empties.',fa:'The only adder. It works on the lowest bits.',ln:'Inverted load.',cn:'Blocks the carry while loading, so a new addition starts with 0.',fc:'Remembers the carry for the next bit.'},
'ripple-counter':{a:'Clocked by the real clock.',b:'Clocked by q[0].',c:'Clocked by q[1].'},
'decade-counter':{hit:'10 is the first number with bits 3 and 1 both 1. The delay #2 makes the clear pulse wide enough to simulate well.',clr:'Clear on external reset or at 10.',a:'Clocked by the real clock.',b:'Clocked by q[0].',c:'Clocked by q[1].',d:'Clocked by q[2].'},
'sync-updown':{mn:'Down mode.',na:'Inverted q[0].',nb:'Inverted q[1].',tb:'Up: toggle when q[0] = 1. Down: toggle when q[0] = 0.',u:'Up mode and all lower bits are 1.',d:'Down mode and all lower bits are 0.',tc:'Toggle bit 2 in either case.',fa:'T = 1: bit 0 toggles on every clock.',fb:'Bit 1.',fc:'Bit 2.'},
'mod-n':{jc:'Bit 2 must rise after 011.',ja:'Bit 0 must not rise after 100.',fa:'J = QC\', K = 1.',fb:'J = K = QA, so it toggles when bit 0 is 1.',fc:'J = QBQA, K = 1.'},
'lockout':{n2:'Inverted bit.',n1:'Inverted bit.',n0:'Inverted bit.',a:'Term Q2Q1\'.',b:'Term Q2Q0\'.',c:'Term Q2\'Q1Q0: step 3 → 7.',t2:'When bit 2 must flip.',d:'Term Q1Q0\'.',e:'Term Q2\'Q1\'Q0: step 1 → 3.',t1:'When bit 1 must flip.',f:'Term Q2\'Q1\'Q0\': step 0 → 1.',g:'Term Q2Q0: step 7 → 6, and recovery from 5.',t0:'When bit 0 must flip.',f2:'Bit 2.',f1:'Bit 1.',f0:'Bit 0.'},
'freq-divider':{a:'T = 1: toggles on every clock, so it divides by 2.',b:'Toggles on every second clock, so it divides by 4.'},
'ring-counter':{fa:'Reset sets this one to 1. The last output returns here.',fb:'Takes the bit from the first stage.',fc:'Takes the bit from the second stage.',fd:'Takes the bit from the third stage.'},
'johnson-counter':{n:'The twist: the last bit returns inverted.',fa:'Receives the inverted last bit.',fb:'Next stage.',fc:'Next stage.',fd:'Last stage.'},
'ram':{a1n:'Inverted address bit.',a0n:'Inverted address bit.','sel[0]':'Write to word 0.','sel[1]':'Write to word 1.','sel[2]':'Write to word 2.','sel[3]':'Write to word 3.',w0:'Word 0.',w1:'Word 1.',w2:'Word 2.',w3:'Word 3.'},
'rom':{d:'Makes all eight minterms of the address.','s[0]':'Squares 1, 9, 25 and 49 are odd.','s[2]':'Squares 4 and 36 contain a 4.','s[3]':'Squares 9 and 25 contain an 8.','s[4]':'Squares 16, 25 and 49 contain a 16.','s[5]':'Squares 36 and 49 contain a 32.'},
'pla':{bn:'Inverted input column.',p1:'Product term AC, shared by both outputs.',p2:'Product term BC.',p3:'Product term AB\'.',f1:'F1 = AC + BC.',f2:'F2 = AC + AB\'.'},
'pal':{xn:'Inverted input column.',yn:'Inverted input column.',zn:'Inverted input column.',p1:'Term XZ\'.',p2:'Term X\'Y\'Z.',p3:'Term YZ\'.',a:'Fixed OR of the three terms.',p4:'Term X\'Y\'.',p5:'Term XY.',b:'Fixed OR of the two terms.',c:'The same term YZ\' as p3, made again.',p6:'Term X\'Y.',d:'Z OR the term X\'Y.'},
'hamming-encoder':{'h[3]':'Data goes to position 3, the first free place.','h[5]':'Position 4 is a parity bit, so the next data bit goes to 5.','h[6]':'Data.','h[7]':'Data.','h[9]':'Position 8 is a parity bit, so data continues at 9.','h[10]':'Data.','h[11]':'Data.','h[12]':'The last data bit.','h[1]':'P1 covers positions 3, 5, 7, 9, 11.','h[2]':'P2 covers positions 3, 6, 7, 10, 11.','h[4]':'P4 covers positions 5, 6, 7, 12.','h[8]':'P8 covers positions 9 to 12.'},
'hamming-decoder':{'c[0]':'Check 1: all odd positions.','c[1]':'Check 2: positions 2, 3, 6, 7, 10, 11.','c[2]':'Check 4: positions 4, 5, 6, 7, 12.','c[3]':'Check 8: positions 8 to 12.','fixed[i]':'Flips the bit only if this position is the wrong one.'}};

const LINES={};
const add=(ids,txt)=>txt.trim().split('\n').forEach(l=>{const n=l.lastIndexOf(' => ');for(const i of ids.split(' '))LINES[i+'|'+norm(l.slice(0,n))]=l.slice(n+4)});
function norm(s){return s.replace(/\/\/.*$/gm,'').replace(/\s+/g,' ').trim()}
add('*',String.raw`
always @(*) => Run this block again whenever any signal read inside it changes. The * finds those signals for you, so none can be forgotten. This makes combinational logic.
always @(*) begin => Run this block whenever any signal read inside it changes. **begin** opens a group of several statements.
always @(posedge clk) => Do the next statement only at the rising edge of clk. This is what creates flip-flops.
always @(posedge clk or posedge rst) => Run at the rising clock edge, or at once when rst goes high. rst is in the list, so the reset is **asynchronous**.
always @(negedge clk or posedge rst) => Run at the **falling** clock edge, or at once when rst goes high.
assign qn = ~q; => qn is always the opposite of q.
assign sum = a ^ b ^ cin; => XOR of three bits: 1 when an odd number of them is 1.
assign cout = (a & b) | (b & cin) | (a & cin); => Majority: 1 when at least two of the three bits are 1.
if (rst) q <= 1'b0; => Reset is checked **first**, so it wins over everything else. It gives a known start value.
if (rst) q <= 4'b0000; => Reset is checked first and clears all four bits.
if (rst) q <= 3'b000; => Reset is checked first and clears all three bits.
if (rst) q <= 3'd0; => Reset is checked first. The counter starts from 0.
else q <= d; => No reset, so this was a clock edge: store the input. <= makes all flip-flops update together.
else q <= next; => At the clock edge, the computed next value becomes the present value.
else state <= next; => At the clock edge, move to the next state.
if (rst) state <= 2'b00; => Reset goes to the start state, code 00.
if (rst) state <= A; => Reset goes to the start state A.
integer i; => Loop variable. It exists only while the tool unrolls the loop; it does not become hardware.
genvar i; => A loop variable for **generate**. It is used at build time only.
generate => Starts a region where hardware is created by a loop.
begin => Opens a group of statements.
else => Otherwise. Here: no reset, so a normal clock edge.
else begin => Otherwise do all the statements up to the matching end.
if (en) => Do the next statement only while the enable is 1.
reg [1:0] next; => Holds the next state. It is reg because always writes it, but it becomes plain gates, not a flip-flop.
case (state) => Look at the present state and pick the matching line.
assign sout = q[0]; => The last flip-flop is the serial output.
if (rst) q <= 4'b1000; => Reset loads a single 1. Without it the ring would be empty.
else if (t) q <= ~q; => If t = 1, store the opposite of q. If t = 0 nothing is written, so q holds.
else q <= ~q; => T is fixed at 1, so toggle on every active edge.
else q <= q ^ t; => XOR with t flips exactly those bits whose t is 1.
`);
add('half-adder',String.raw`
assign sum = a ^ b; => Sum equation. XOR gives 1 when the inputs differ.
assign carry = a & b; => Carry equation. AND gives 1 only when both are 1.
sum = a ^ b; => Same XOR, now as a procedural statement. = is used because this is combinational logic.
carry = a & b; => Same AND. It is assigned every time the block runs, so there is no latch.
`);
add('full-adder',`{cout, sum} = a + b + cin; => { } joins two bits into one 2-bit target. The result 0 to 3 fits exactly: high bit to cout, low bit to sum.`);
add('parallel-adder',String.raw`
assign {cout, s} = a + b + cin; => The left side is 5 bits wide, so the addition is done in 5 bits and the carry is not lost.
reg c; => A helper variable for the running carry. It becomes the wires between the stages.
c = cin; => The first stage starts with the external carry.
for (i = 0; i < 4; i = i + 1) begin => Repeat for bits 0 to 3. The tool makes four copies of the logic. It does **not** take four clocks.
s[i] = a[i] ^ b[i] ^ c; => Sum of this bit, using the present carry.
c = (a[i] & b[i]) | (c & (a[i] ^ b[i])); => New carry for the next round. = updates c at once, which is exactly what the chain needs.
cout = c; => After the last round, c is the final carry.
`);
add('half-subtractor',String.raw`
assign diff = a ^ b; => Difference: 1 when the bits differ.
assign borrow = ~a & b; => Borrow only when a = 0 and b = 1. ~ inverts a.
case ({a, b}) => Join a and b into a 2-bit number and look up the row.
2'b00: {borrow, diff} = 2'b00; => 0 − 0 = 0, no borrow.
2'b01: {borrow, diff} = 2'b11; => 0 − 1: difference 1 and borrow 1.
2'b10: {borrow, diff} = 2'b01; => 1 − 0 = 1, no borrow.
2'b11: {borrow, diff} = 2'b00; => 1 − 1 = 0, no borrow. All four cases are listed, so no latch appears.
`);
add('full-subtractor',String.raw`
assign diff = a ^ b ^ bin; => 1 when an odd number of inputs is 1.
assign bout = (~a & b) | (~a & bin) | (b & bin); => The three K-map groups: borrow when b + bin is greater than a.
{bout, diff} = {1'b0, a} - b - bin; => a is written as 2 bits. If the result is negative, the top bit becomes 1, and that is the borrow.
`);
add('adder-subtractor',String.raw`
wire [3:0] x = b ^ {4{m}}; => {4{m}} repeats m four times. XOR then keeps b (m = 0) or inverts it (m = 1).
assign {cout, s} = a + x + m; => One adder for both jobs. Adding m supplies the "+ 1" of 2's complement.
if (m) {cout, s} = {1'b0, a} + {1'b0, ~b} + 5'd1; => Subtract: a + b' + 1. The 1'b0 in front keeps ~b at 4 bits, so cout stays correct.
else {cout, s} = a + b; => Add. The else covers the other case, so both outputs always get a value.
`);
add('carry-look-ahead',String.raw`
wire [3:0] p = a ^ b; => Propagate for all four bits in one line.
wire [3:0] g = a & b; => Generate for all four bits in one line.
assign c1 = g[0] | (p[0] & c0); => Created in bit 0, or c0 passed through bit 0.
assign c2 = g[1] | (p[1] & g[0]) | (p[1] & p[0] & c0); => c1 has been replaced by its equation, so there is no waiting for it.
assign c3 = g[2] | (p[2] & g[1]) | (p[2] & p[1] & g[0]) | (p[2] & p[1] & p[0] & c0); => Same expansion for bit 3. Each term is one way for a carry to arrive.
assign c4 = g[3] | (p[3] & g[2]) | (p[3] & p[2] & g[1]) | (p[3] & p[2] & p[1] & g[0]) | (p[3] & p[2] & p[1] & p[0] & c0); => The final carry, with five possible sources.
assign s = p ^ {c3, c2, c1, c0}; => The carries are joined into a 4-bit vector, so all sum bits are made together.
reg [3:0] p, g; => Helper variables. They are reg because always writes them.
reg [4:0] c; => Five carries, c[0] to c[4].
p = a ^ b; => Propagate bits.
g = a & b; => Generate bits.
c[0] = c0; => The first carry is the input.
for (i = 0; i < 4; i = i + 1) => Repeat the carry rule for each bit. No begin is needed for a single statement.
c[i+1] = g[i] | (p[i] & c[i]); => The carry rule: created here, or passed on.
s = p ^ c[3:0]; => Sum bits from propagate and carries.
c4 = c[4]; => Hand the last carry to the output.
`);
add('bcd-adder',String.raw`
wire [4:0] z = a + b + cin; => Binary sum in **5 bits**, because it can reach 19.
assign cout = z[4] | (z[3] & z[2]) | (z[3] & z[1]); => 1 when the sum is above 9: 16 or more, or 12 to 15, or 10 and 11.
assign s = z[3:0] + (cout ? 4'd6 : 4'd0); => Add 6 only if a correction is needed. ?: chooses between 6 and 0.
reg [4:0] z; => 5-bit helper for the binary sum.
z = a + b + cin; => First a normal addition.
if (z > 9) begin => Is it still a legal decimal digit?
z = z + 5'd6; => No: jump over the six unused codes.
cout = 1'b1; => Tell the next digit that there is a carry.
end else => The sum was 9 or less.
cout = 1'b0; => No carry. Assigning it here too prevents a latch.
s = z[3:0]; => The lower four bits are the decimal digit.
`);
add('incrementer',String.raw`
assign s[0] = ~a[0]; => The lowest bit always flips when you add 1.
assign s[1] = a[1] ^ a[0]; => Flip bit 1 if bit 0 was 1.
assign s[2] = a[2] ^ (&a[1:0]); => &a[1:0] is 1 when both lower bits are 1. Only then flip bit 2.
assign s[3] = a[3] ^ (&a[2:0]); => Flip bit 3 when all three lower bits are 1.
assign cout = &a; => A carry leaves only when a = 1111.
{cout, s} = a + 5'd1; => 5'd1 makes the addition 5 bits wide, so the carry is kept.
`);
add('multiplier',String.raw`
wire [3:0] pp0 = b[0] ? {2'b00, a} : 4'd0; => Row 0: a if b[0] = 1, else 0. Two zeros in front make it 4 bits.
wire [3:0] pp1 = b[1] ? {1'b0, a, 1'b0} : 4'd0; => Row 1: a moved one place left (a zero at the end) if b[1] = 1.
assign p = pp0 + pp1; => Add the rows.
p = a * b; => Multiply. p is 4 bits, so the full product is kept.
`);
add('comparator',String.raw`
assign eq = (a == b); => == gives a 1-bit answer: 1 if all bits match.
assign gt = (a > b); => Unsigned compare.
assign lt = ~(eq | gt); => Not equal and not greater, so it must be smaller. This saves a second comparator.
eq = 1'b0; gt = 1'b0; lt = 1'b0; => Default values. Whatever happens below, every output already has a value, so no latch appears.
if (a == b) eq = 1'b1; => Equal: only eq is raised.
else if (a > b) gt = 1'b1; => Checked only if they are not equal.
else lt = 1'b1; => The only case left.
`);
add('decoder',String.raw`
assign y = en ? (8'b1 << a) : 8'b0; => 8'b1 is 00000001. Shifting it left by a puts the 1 at position a. With en = 0 all outputs are 0.
y = 8'b0; => Default: all outputs off. This also prevents latches.
case (a) => Which output is addressed?
`);
add('seven-segment',String.raw`
assign seg[6] = b[3] | b[1] | (b[2] & b[0]) | (~b[2] & ~b[0]); => Segment a (top). It is off only for 1 and 4.
assign seg[5] = ~b[2] | (~b[1] & ~b[0]) | (b[1] & b[0]); => Segment b (upper right). It is off only for 5 and 6.
assign seg[4] = b[2] | ~b[1] | b[0]; => Segment c (lower right). It is off only for 2.
assign seg[3] = b[3] | (~b[2] & ~b[0]) | (~b[2] & b[1]) | (b[1] & ~b[0]) | (b[2] & ~b[1] & b[0]); => Segment d (bottom). It is off for 1, 4 and 7.
assign seg[2] = (~b[2] & ~b[0]) | (b[1] & ~b[0]); => Segment e (lower left). It is on for 0, 2, 6 and 8.
assign seg[1] = b[3] | (~b[1] & ~b[0]) | (b[2] & ~b[1]) | (b[2] & ~b[0]); => Segment f (upper left). It is off for 1, 2, 3 and 7.
assign seg[0] = b[3] | (b[2] & ~b[1]) | (~b[2] & b[1]) | (b[1] & ~b[0]); => Segment g (middle). It is off for 0, 1 and 7.
case (b) => Look up the pattern for this digit.
default: seg = 7'b0000000; => Codes 10 to 15: display off. Without this line a latch would appear.
`);
add('encoder',String.raw`
assign y[2] = |d[7:4]; => | in front of a vector ORs all its bits: is any of d4 to d7 active?
assign y[1] = d[2] | d[3] | d[6] | d[7]; => Inputs whose number has a 1 in the middle bit.
assign y[0] = d[1] | d[3] | d[5] | d[7]; => The odd-numbered inputs.
case (d) => Compare the whole 8-bit input with each one-hot pattern.
default: y = 3'd0; => No input or several inputs: give 0. It also prevents a latch.
`);
add('priority-encoder',String.raw`
assign y = d[3] ? 2'd3 : d[2] ? 2'd2 : d[1] ? 2'd1 : 2'd0; => Tested from left to right. If d[3] = 1 the answer is 3 and the rest does not matter.
assign v = |d; => OR of all bits: is anyone active?
v = 1'b1; => Assume valid. Only the default branch changes this.
casez (d) => A case in which ? means "any value".
4'b1???: y = 2'd3; => d[3] is 1. The others are ignored.
4'b01??: y = 2'd2; => d[3] is 0 and d[2] is 1.
4'b001?: y = 2'd1; => Only now can d[1] win.
4'b0001: y = 2'd0; => Only d[0] is active.
default: begin y = 2'd0; v = 1'b0; end => Nothing is active: y has no meaning, so v = 0.
`);
add('mux',String.raw`
assign y = s[1] ? (s[0] ? d[3] : d[2]) : (s[0] ? d[1] : d[0]); => condition ? value if 1 : value if 0. s[1] picks the half, s[0] picks the input inside it.
case (s) => Look at the select lines.
`);
add('demux',String.raw`
assign y = {3'b000, din} << s; => din becomes the lowest of 4 bits and is shifted left by s places. Zeros fill the rest.
y = 4'b0000; => First switch all outputs off. Without this the other three would be latches.
y[s] = din; => Then write the data to output number s. In an always block with = the last assignment wins.
`);
add('sr-latch',String.raw`
assign q = en ? (s | (~r & q)) : q; => Enabled: S + R'Q. Not enabled: q = q, so it holds. q on both sides is the feedback loop.
case ({s, r}) => Which command is given?
2'b01: q = 1'b0; => R only: reset.
2'b10: q = 1'b1; => S only: set.
2'b11: q = 1'bx; => Not allowed. x marks "unknown" in simulation, so you notice the mistake.
default: ; => 00: do nothing. q keeps its value, which is the memory.
`);
add('d-latch',String.raw`
assign q = en ? d : q; => en = 1: pass d. en = 0: feed q back to itself, so it holds.
if (en) q = d; => No else. When en = 0, q is not written, and Verilog must keep the old value. That is the latch.
`);
add('d-ff',String.raw`
assign q = en ? d : q; => The latch as a mux with feedback.
assign m = clk ? m : d; => Master: open (follows d) while clk = 0, holds while clk = 1.
assign q = clk ? m : q; => Slave: shows m while clk = 1, holds while clk = 0.
q <= d; => Store d at the edge. Always use <= in clocked blocks.
`);
add('sr-ff',String.raw`
assign d = s | (~r & q); => The characteristic equation: next Q = S + R'Q.
case ({s, r}) => Read both inputs as one 2-bit command at the clock edge.
2'b01: q <= 1'b0; => Reset.
2'b10: q <= 1'b1; => Set.
2'b11: q <= 1'bx; => Not allowed, so show x in simulation.
default: q <= q; => 00: hold.
`);
add('jk-ff',String.raw`
assign d = (j & ~q) | (~k & q); => The characteristic equation: next Q = JQ' + K'Q.
case ({j, k}) => Read both inputs as one 2-bit command.
2'b00: q <= q; => Hold.
2'b01: q <= 1'b0; => Reset.
2'b10: q <= 1'b1; => Set.
2'b11: q <= ~q; => Toggle: the case that SR could not handle.
`);
add('master-slave-jk',String.raw`
if (rst) q <= #1 1'b0; => Reset. #1 means the output changes 1 time unit later, like a real gate.
else if (en) begin => The latch listens only while its enable is 1.
if (s) q <= #1 1'b1; => Set.
else if (r) q <= #1 1'b0; => Reset. With s = r = 0 nothing is written, so it holds.
assign #1 y = rst ? 1'b0 : clk ? ((j & ~q) | (~(k & q) & y)) : y; => Master. While clk = 1 it takes the JK result, while clk = 0 it holds y.
assign #1 q = rst ? 1'b0 : clk ? q : y; => Slave. While clk = 1 it holds, while clk = 0 it copies y.
reg y; => The master's stored bit.
if (rst) y <= 1'b0; => Clear the master.
else y <= (j & ~q) | (~k & q); => The master stores the JK result at the rising edge.
else q <= y; => The slave shows it at the falling edge.
`);
add('t-ff',`assign d = t ^ q; => t = 1 gives ~q, t = 0 gives q.`);
add('ff-conversion',String.raw`
else if (s) q <= 1'b1; => Set.
else if (r) q <= 1'b0; => Reset. If neither is 1, q holds.
assign s = j & ~q; => Conversion logic: S = JQ'.
assign r = k & q; => Conversion logic: R = KQ.
else q <= s | (~r & q); => SR characteristic equation, stored at the clock edge.
else if (j & ~q) q <= 1'b1; => Q is 0 and J asks for 1.
else if (k & q) q <= 1'b0; => Q is 1 and K asks for 0. Otherwise hold.
`);
add('moore-fsm',String.raw`
assign next[1] = state[0] | (state[1] & ~x); => The next state is c (10) from b, or from c when x = 0.
assign next[0] = ~state[1] & ~state[0]; => The next state is b (01) only from a (00).
assign y = state[1]; => Moore output: uses the state only. state[1] is 1 only in c.
localparam A = 2'b00, B = 2'b01, C = 2'b10; => Names for the state codes. localparam is a constant that cannot be changed from outside.
A: next = B; => From a always go to b.
B: next = C; => From b always go to c.
C: next = x ? A : C; => From c go to a when x = 1, otherwise stay.
default: next = A; => The unused code 11 returns to a. This is the safe way.
y = (state == C); => The compare gives 1 only in state c.
`);
add('mealy-fsm state-reduction',`wire a = state[1], b = state[0]; => Short names for the two state bits. No extra hardware.`);
add('mealy-fsm',String.raw`
assign next[1] = (state[0] & ~x) | (state[1] & ~state[0] & x); => High bit is 1 for S2 (a 0 after a 1) and for S3 (a 1 after "10").
assign next[0] = x; => States S1 and S3 are the ones in which the last input was 1.
assign y = state[1] & state[0] & x; => In S3 with x = 1. Because x is in the equation, this is a Mealy output.
localparam S0 = 2'd0, S1 = 2'd1, S2 = 2'd2, S3 = 2'd3; => Readable names. The number tells how many bits of 1011 have matched.
if (rst) state <= S0; => Start with nothing matched.
y = 1'b0; => Default output, so only the matching case has to change it.
S0: next = x ? S1 : S0; => A 1 may start the pattern.
S1: next = x ? S1 : S2; => Seen "1". A 0 continues to "10". Another 1 is still a possible start.
S2: next = x ? S3 : S0; => Seen "10". A 1 gives "101". A 0 breaks the pattern.
S3: begin => Seen "101". Two things happen here, so begin and end are used.
next = x ? S1 : S2; => After a match go to S1 (overlap). On a 0 the last two bits are "10", so go to S2.
y = x; => Output 1 at once if the final 1 arrives.
`);
add('state-reduction',String.raw`
assign next = {x | (a ^ b), ~(a ^ x)}; => { } joins the two next-state bits: DA = X + (A XOR B) and DB = A XNOR X.
assign y = (~a & b & ~x) | (a & ~b & x); => 1 in state b with x = 0, or in state c with x = 1.
localparam A = 2'd0, B = 2'd1, C = 2'd2, D = 2'd3; => Names for the four states that remain.
A: begin next = x ? C : B; y = 1'b0; end => State a: go to b or c, output 0.
B: begin next = x ? C : D; y = ~x; end => State b: go to d or c. Output is 1 when x = 0. The old "next e" is now c.
C: begin next = x ? D : C; y = x; end => State c: stay or go to d. Output is 1 when x = 1.
D: begin next = x ? D : A; y = 1'b0; end => State d: go to a or stay, output 0. All four codes are used, so no default is needed.
`);
add('hazards',String.raw`
assign t = (x & ~y) | (~x & z) | (~y & z); => Two K-map groups plus the redundant group Y'Z that covers the gap.
case ({x, y, z}) => Read the inputs as a minterm number.
3'd1, 3'd3, 3'd4, 3'd5: t = 1'b1; => Several values can share one line. These are the minterms with output 1.
default: t = 1'b0; => All other minterms.
`);
add('siso-sipo',String.raw`
assign next = {din, q[3:1]}; => New bit on the left, old bits 3 to 1 move one place right. The old q[0] drops out.
q[3] <= din; => The new bit enters the first stage.
for (i = 0; i < 3; i = i + 1) => Repeat for the other three bits.
q[i] <= q[i+1]; => Each bit takes the old value of its left neighbour.
`);
add('pipo',String.raw`
assign y = s ? b : a; => A 2:1 mux.
assign next = load ? d : q; => New data or the old value.
else if (load) q <= d; => Write only when load = 1. Otherwise the register holds. In a clocked block this is **not** a latch.
`);
add('piso',String.raw`
assign next = shift ? {1'b0, q[3:1]} : x; => Shift right with a 0 filling the left side, or load the new word.
else if (shift) q <= q >> 1; => >> 1 moves all bits one place right and puts a 0 on the left.
else q <= x; => Load all bits together.
`);
add('universal-shift',String.raw`
assign y = s[1] ? (s[0] ? d : c) : (s[0] ? b : a); => A 4:1 mux made of three 2:1 choices.
assign next = (s == 2'b00) ? q : (s == 2'b01) ? {sr, q[3:1]} : (s == 2'b10) ? {q[2:0], sl} : i; => Four choices in order: hold, right (sr enters on the left), left (sl enters on the right), load.
case (s) => Which operation is selected?
2'b00: q <= q; => Hold.
2'b01: q <= {sr, q[3:1]}; => Shift right. sr fills the top bit.
2'b10: q <= {q[2:0], sl}; => Shift left. sl fills the lowest bit.
2'b11: q <= i; => Parallel load.
`);
add('serial-adder',String.raw`
wire [3:0] n = load ? d : {si, q[3:1]}; => Next word: load d, or shift right with si entering on the left.
reg [3:0] rb; => Register B.
assign s = acc[0] ^ rb[0] ^ carry; => Sum of the two lowest bits and the stored carry.
assign co = (acc[0] & rb[0]) | (carry & (acc[0] ^ rb[0])); => Carry for the next bit.
if (rst) {acc, rb, carry} <= 9'd0; => 4 + 4 + 1 = 9 bits cleared in one statement.
else {acc, rb, carry} <= load ? {a, b, 1'b0} : {s, acc[3:1], 1'b0, rb[3:1], co}; => Load both numbers and clear the carry, or shift both registers and store the new carry.
if (rst) begin => Reset branch with several statements.
acc <= 0; rb <= 0; carry <= 0; => Clear everything.
end else if (load) begin => Load branch.
acc <= a; rb <= b; carry <= 0; => Take both numbers and start with carry 0.
end else begin => Normal step: add one bit pair.
{carry, acc[3]} <= acc[0] + rb[0] + carry; => 1-bit sum goes to the top of acc, the carry is kept. The right side uses the old values.
acc[2:0] <= acc[3:1]; => The other bits of acc move right.
rb <= {1'b0, rb[3:1]}; => rb moves right and a 0 enters.
`);
add('ripple-counter',String.raw`
assign next = ~q; => Every flip-flop has T = 1, so its next value is its opposite.
always @(negedge clk or posedge rst) if (rst) q[0] <= 1'b0; else q[0] <= next[0]; => Stage 0 toggles at each falling edge of clk.
always @(negedge q[0] or posedge rst) if (rst) q[1] <= 1'b0; else q[1] <= next[1]; => Stage 1 uses **q[0] as its clock**: it toggles when q[0] goes from 1 to 0.
always @(negedge q[1] or posedge rst) if (rst) q[2] <= 1'b0; else q[2] <= next[2]; => Stage 2 is clocked by q[1].
wire [2:0] ck = {q[1:0], clk}; => The clock of each stage: ck[0] = clk, ck[1] = q[0], ck[2] = q[1].
for (i = 0; i < 3; i = i + 1) begin : stage => Make three copies of the block. A generate loop needs a name, here stage.
always @(negedge ck[i] or posedge rst) => Each copy has its own clock.
if (rst) q[i] <= 1'b0; => Clear this stage.
else q[i] <= ~q[i]; => Toggle this stage.
`);
add('decade-counter',String.raw`
assign #2 clr = rst | (q[3] & q[1]); => Clear at reset or when the count is 1010. #2 is a small delay that keeps the pulse long enough.
always @(negedge clk or posedge clr) if (clr) q[0] <= 1'b0; else q[0] <= ~q[0]; => Stage 0 toggles with the clock.
always @(negedge q[0] or posedge clr) if (clr) q[1] <= 1'b0; else q[1] <= ~q[1]; => Stage 1 toggles when q[0] falls.
always @(negedge q[1] or posedge clr) if (clr) q[2] <= 1'b0; else q[2] <= ~q[2]; => Stage 2 toggles when q[1] falls.
always @(negedge q[2] or posedge clr) if (clr) q[3] <= 1'b0; else q[3] <= ~q[3]; => Stage 3 toggles when q[2] falls.
if (rst) q <= 4'd0; => Start from 0.
else if (q == 4'd9) q <= 4'd0; => After 9 return to 0. A synchronous counter checks N − 1, not N.
else q <= q + 4'd1; => Otherwise count up.
`);
add('sync-updown',String.raw`
assign t[0] = 1'b1; => Bit 0 toggles on every clock.
assign t[1] = ~(m ^ q[0]); => XNOR: toggle when m and q[0] are equal. That covers up with 1 and down with 0.
assign t[2] = m ? &q[1:0] : ~|q[1:0]; => Up: both lower bits are 1. Down: both are 0 (~| is a reduction NOR).
else if (m) q <= q + 3'd1; => Count up. 111 + 1 wraps to 000 by itself.
else q <= q - 3'd1; => Count down. 000 − 1 wraps to 111.
`);
add('mod-n',String.raw`
else q <= (j & ~q) | (~k & q); => JK characteristic equation, stored at the clock edge.
assign next = (q == 3'd4) ? 3'd0 : q + 3'd1; => After 4 go to 0, otherwise add 1. That gives five states.
if (rst) q <= 0; => Start from 0. A plain 0 is stretched to the width of q.
else if (q >= N-1) q <= 0; => Last count reached. With >= the counter also recovers from the unused states 5, 6, 7.
else q <= q + 1; => Otherwise count up.
`);
add('lockout',String.raw`
assign t[2] = (q[2] & ~q[1]) | (q[2] & ~q[0]) | (~q[2] & q[1] & q[0]); => Bit 2 flips at 3 → 7, 6 → 0, and when recovering from 4 and 5.
assign t[1] = (q[1] & ~q[0]) | (~q[2] & ~q[1] & q[0]); => Bit 1 flips at 1 → 3, 6 → 0, and when recovering from 2.
assign t[0] = (~q[2] & ~q[1] & ~q[0]) | (q[2] & q[0]); => Bit 0 flips at 0 → 1, 7 → 6, and when recovering from 5.
case (q) => The present count decides the next one.
default: q <= 3'd0; => Unused states 2, 4 and 5 go to 0. This line prevents lockout.
`);
add('freq-divider',String.raw`
reg [1:0] c; => A 2-bit counter.
assign next = {c[1] ^ c[0], ~c[0]}; => Counter equations: bit 0 always flips, bit 1 flips when bit 0 is 1.
assign {div4, div2} = c; => Split the counter into the two outputs.
if (rst) c <= 2'b00; => Start from 0.
else c <= next; => Update at the clock edge.
if (rst) {div4, div2} <= 2'b00; => Both outputs start at 0.
else {div4, div2} <= {div4, div2} + 2'd1; => The outputs themselves form the counter and count up.
`);
add('ring-counter',String.raw`
always @(posedge clk or posedge pre) => Rising clock edge, or preset at once.
if (pre) q <= 1'b1; => Preset loads 1, not 0. This is the 1 that will circulate.
assign next = {q[0], q[3:1]}; => Rotate right: the last bit comes back to the front.
case (q) => The present position of the 1.
4'b1000: q <= 4'b0100; => Move the 1 one place right.
4'b0100: q <= 4'b0010; => Move it again.
4'b0010: q <= 4'b0001; => Move it to the last place.
default: q <= 4'b1000; => From 0001 return to the start. Any illegal state is repaired too.
`);
add('johnson-counter',String.raw`
assign next = {~q[0], q[3:1]}; => Rotate right, but the returning bit is inverted.
q <= q >> 1; => Shift all bits right. A 0 enters at the top for the moment.
q[3] <= ~q[0]; => Replace the top bit. When two <= write the same bit, the last one wins.
`);
add('ram',String.raw`
always @(posedge clk) if (en) q <= d; => One word: store d at the clock edge if it is selected.
wire [3:0] sel; => One write-select line for each word.
wire [3:0] q0, q1, q2, q3; => The stored contents of the four words.
assign dout = addr[1] ? (addr[0] ? q3 : q2) : (addr[0] ? q1 : q0); => Read mux: shows the word that addr points to.
reg [15:0] m; => 4 words × 4 bits = 16 bits in one vector.
wire [15:0] mask = 16'h000F << (addr * 4); => 000F in hex is four 1s. They are shifted to the place of the chosen word.
assign next = we ? ((m & ~mask) | ({4{din}} & mask)) : m; => Write: clear the old word, put din in its place, keep the rest. No write: keep m.
assign dout = m[addr*4 +: 4]; => +: 4 means "4 bits starting here". A normal [a:b] range does not allow a variable start.
always @(posedge clk) m <= next; => Update the storage at the clock edge.
reg [3:0] mem [0:3]; => A memory array: 4 words (0 to 3), each 4 bits wide. The width is in front, the depth is behind.
if (we) mem[addr] <= din; => Write at the clock edge, only when write enable is 1.
assign dout = mem[addr]; => Read without a clock: the output follows the address.
`);
add('rom',String.raw`
assign m = 8'b1 << a; => A 3:8 decoder: a single 1 at position a.
assign s[1] = 1'b0; => No square from 0 to 49 has this bit set, so it is constant 0.
assign s[0] = a[0]; => The square of an odd number is odd.
assign s[2] = a[1] & ~a[0]; => 1 for inputs 2 and 6.
assign s[3] = a[0] & (a[2] ^ a[1]); => 1 for inputs 3 and 5.
assign s[4] = a[2] & (~a[1] | a[0]); => 1 for inputs 4, 5 and 7.
assign s[5] = a[2] & a[1]; => 1 for inputs 6 and 7.
case (a) => The address selects one row of the table.
`);
add('pla',String.raw`
wire p1 = a & c; => The shared product term AC. It is made once.
assign f1 = p1 | (b & c); => F1 = AC + BC.
assign f2 = p1 | (a & ~b); => F2 = AC + AB'.
case ({a, b, c}) => Read the inputs as a minterm number.
3'd3: {f1, f2} = 2'b10; => Minterm 3 belongs to F1 only.
3'd4: {f1, f2} = 2'b01; => Minterm 4 belongs to F2 only.
3'd5, 3'd7: {f1, f2} = 2'b11; => Minterms 5 and 7 belong to both.
default: {f1, f2} = 2'b00; => All the others give 0.
`);
add('pal',String.raw`
assign a = (x & ~z) | (~x & ~y & z) | (y & ~z); => A = XZ' + X'Y'Z + YZ'.
assign b = ~(x ^ y); => B = X'Y' + XY is the XNOR of x and y.
assign c = y & ~z; => C = YZ'.
assign d = z | (~x & y); => D = Z + X'Y.
case ({x, y, z}) => Read the inputs as a minterm number.
`);
add('hamming-encoder',String.raw`
wire p1 = d[7] ^ d[6] ^ d[4] ^ d[3] ^ d[1]; => P1 is the XOR of the data at positions 3, 5, 7, 9, 11.
wire p2 = d[7] ^ d[5] ^ d[4] ^ d[2] ^ d[1]; => P2 is the XOR of the data at positions 3, 6, 7, 10, 11.
wire p4 = d[6] ^ d[5] ^ d[4] ^ d[0]; => P4 is the XOR of the data at positions 5, 6, 7, 12.
wire p8 = ^d[3:0]; => ^ in front of a vector XORs all its bits: positions 9 to 12.
assign h = {p1, p2, d[7], p4, d[6:4], p8, d[3:0]}; => Join everything in position order 1 to 12.
integer i, j; => Two loop variables. They do not become hardware.
h = {2'b00, d[7], 1'b0, d[6:4], 1'b0, d[3:0]}; => Place the data and put 0 at the parity positions 1, 2, 4 and 8.
for (i = 1; i <= 8; i = i * 2) => i takes the values 1, 2, 4, 8: the parity positions.
for (j = i + 1; j <= 12; j = j + 1) => Look at every later position.
if (j & i) h[i] = h[i] ^ h[j]; => If position j contains bit i in binary, include it in this parity.
`);
add('hamming-decoder',String.raw`
assign m = 16'b1 << c; => A 4:16 decoder: a single 1 at the error position. c = 0 gives m[0], which repairs nothing.
for (i = 1; i <= 12; i = i + 1) begin : fix => Make 12 copies of the repair gate, one per position.
assign c[0] = r[1] ^ r[3] ^ r[5] ^ r[7] ^ r[9] ^ r[11]; => Check 1. The result is 0 if this group is still even.
assign c[1] = r[2] ^ r[3] ^ r[6] ^ r[7] ^ r[10] ^ r[11]; => Check 2.
assign c[2] = r[4] ^ r[5] ^ r[6] ^ r[7] ^ r[12]; => Check 4.
assign c[3] = r[8] ^ r[9] ^ r[10] ^ r[11] ^ r[12]; => Check 8. Together c is the position of the wrong bit.
assign fixed = r ^ ((c == 0) ? 12'd0 : (12'h800 >> (c - 4'd1))); => c = 0: change nothing. Otherwise 800 hex has a 1 at position 1, which is moved to position c, and XOR flips that bit.
c = 4'd0; => Start with 0.
for (i = 1; i <= 12; i = i + 1) => Go through all positions.
if (r[i]) c = c ^ i[3:0]; => If this bit is 1, XOR its position number into c. In a valid word they cancel to 0.
fixed = r; => Start from the received word.
if (c >= 1 && c <= 12) fixed[c] = ~r[c]; => A legal position was found: flip that bit. && is a logical AND of two conditions.
`);
/* rows of lookup tables */
const ROWS=[
['decoder',/^3'd(\d): y\[\d\] = 1'b1;$/,m=>`Address ${m[1]}: switch on output ${m[1]} only.`],
['seven-segment',/^4'd(\d): seg = 7'b(\d+);$/,m=>`Digit ${m[1]}: light segments ${[...m[2]].map((v,i)=>v=='1'?'abcdefg'[i]:'').filter(Boolean).join(', ')}.`],
['encoder',/^8'b[01_]+: y = 3'd(\d);$/,m=>`Only d[${m[1]}] is 1, so the code is ${m[1]}. The _ only makes the number easier to read.`],
['mux',/^2'b(\d\d): y = d\[(\d)\];$/,m=>`Select ${m[1]}: connect input d[${m[2]}].${m[2]=='3'?' All four values are listed, so no default is needed.':''}`],
['lockout',/^3'd(\d): q <= 3'd(\d);$/,m=>`Step ${m[1]} → ${m[2]} of the wanted sequence.`],
['rom',/^3'd(\d): s = 6'd(\d+);$/,m=>`Word ${m[1]} holds ${m[1]} × ${m[1]} = ${m[2]}.`],
['pal',/^3'd(\d): \{a, b, c, d\} = 4'b(\d+);$/,m=>{const o=[...m[2]].map((v,i)=>v=='1'?'ABCD'[i]:'').filter(Boolean);return `Minterm ${m[1]} belongs to ${o.join(', ')}.`}]];

const GN={and:'AND',or:'OR',nand:'NAND',nor:'NOR',xor:'XOR',xnor:'XNOR'}, C=s=>'`'+s.trim()+'`';
const split=s=>{const o=[];let d=0,c='';for(const ch of s){if('({['.includes(ch))d++;if(')}]'.includes(ch))d--;if(ch==','&&!d){o.push(c.trim());c=''}else c+=ch}o.push(c.trim());return o};
function ports(h){const o=[];let dir='',reg=0,w='';for(const p of split(h.replace(/^module \w+ *(#\(.*?\) *)?\(/,'').replace(/\);$/,''))){const m=p.match(/^(?:(input|output)\s*)?(reg\s*)?(\[[^\]]+\]\s*)?(\w+)$/);if(!m)continue;if(m[1]){dir=m[1];reg=!!m[2];w=(m[3]||'').trim()}o.push({n:m[4],dir,reg,w})}return o}
/* returns rows {from, to, code, why, head} */
function explain(t,k,code){
  const src=code.replace(/\n$/,'').split('\n'), mods={}, out=[], tb=k=='t', G=GATE[t.id]||{};
  const st=[];for(let i=0;i<src.length;i++){let s=norm(src[i]),a=i;if(!s){if(src[i].trim())st.push({a,b:i,s:'',c:src[i].trim()});continue}
    const open=x=>/^module/.test(x)?!/;$/.test(x):!/(;|\bbegin( : \w+)?|\bend|\bendcase|\bendmodule|\bendgenerate|\bgenerate|\belse)$/.test(x)&&!/^(always @.*\)|if \(.*\)|else if \(.*\)|for \(.*\)|casez? \(.*\)|\`timescale.*)$/.test(x);
    while(open(s)&&i+1<src.length)s=norm(s+' '+norm(src[++i]));st.push({a,b:i,s})}
  st.forEach(({s})=>{if(/^module/.test(s))mods[s.match(/^module (\w+)/)[1]]=ports(s)});
  const names=Object.keys(mods);
  const P=l=>l.map(p=>C(p.n)+(p.w?' '+p.w:'')).join(', ');
  const why=s=>{let m;
    if(tb&&(m=tbLine(s)))return m;
    const x=LINES[t.id+'|'+s]||LINES['*|'+s];if(x)return x;
    for(const[id,re,f]of ROWS)if(id==t.id&&(m=s.match(re)))return f(m);
    if(m=s.match(/^module (\w+)/)){const p=mods[m[1]],i=p.filter(q=>q.dir=='input'),o=p.filter(q=>q.dir=='output'),last=m[1]==names[names.length-1];
      return `${names.length>1?last?'The main module. ':'A helper module, used further below. ':''}Starts the module and lists its pins. ${i.length?'Inputs: '+P(i)+'. ':''}${o.length?'Outputs: '+P(o)+'.':''}${/#\(/.test(s)?' **parameter** N is a constant that you can change each time you use the module.':''}${o.some(q=>q.reg)?' The outputs marked **reg** are written inside an always block, and Verilog requires reg for that.':''}${/\[1:12\]/.test(s)?' [1:12] numbers the bits from 1, to match Hamming positions.':''}`}
    if(m=s.match(/^(and|or|nand|nor|xor|xnor|not|buf)\s*(#\d+)?\s*(\w+)?(\[3:0\])?\s*\((.*)\);$/)){const a=split(m[5]),o=a[0],r=G[o]||'';
      const eq=m[1]=='not'?`${C(o)} = NOT ${C(a[1])}.`:m[1]=='buf'?`${C(o)} is a copy of ${C(a[1])}.`:`${C(o)} = ${a.slice(1).map(C).join(' '+GN[m[1]]+' ')}.`;
      return `${m[4]?'Four gates at once, one for each bit. ':''}${eq} ${r||G[o.replace(/\[\d\]$/,'')]||''}`.trim()}
    if((m=s.match(/^(\w+) (\w+)\s*(\[3:0\])?\s*\((.*)\);$/))&&mods[m[1]]){const a=split(m[4]),p=mods[m[1]];
      return `${m[3]?'Places four':'Places one'} ${C(m[1])}${m[3]?' blocks':''}, named ${m[2]}. ${G[m[2]]||''} Connections in port order: ${p.map((q,i)=>`${q.n} ${q.dir=='input'?'←':'→'} ${C(a[i])}`).join(', ')}.`}
    if(m=s.match(/^wire (\[[^\]]+\] )?([\w, ]+);$/))return `Internal wire${/,/.test(m[2])||m[1]?'s':''}${m[1]?' '+m[1].trim():''}. They join the blocks inside this module and cannot be seen from outside.`;
    if(/^endmodule$/.test(s))return 'The module ends here.'; if(/^(end|endcase|endgenerate)$/.test(s))return s=='end'?'Closes the matching begin.':s=='endcase'?'Closes the case.':'Closes the generate region.';
    return ''};
  let prev=null;
  for(const{a,b,s,c}of st){ if(!s){continue}
    const close=/^(end|endcase|endgenerate|endmodule)$/.test(s);
    if(close&&prev?.close&&prev.to==a){prev.to=b+1;prev.code+=' '+s;prev.why=prev.why.replace(/\.$/,'')+(s=='endmodule'?', and the module ends here.':', then '+s+'.');continue}
    prev={from:a+1,to:b+1,code:s,why:why(s),close};out.push(prev)}
  return out;
}
function tbLine(s){let m;const R=[
[/^`timescale/,()=>'1ns is the unit for all delays, 1ps is the precision.'],[/^module tb;/,()=>'A testbench has **no pins**, because nothing is connected from outside.'],
[/^reg .*clk = 0/,()=>'We create the clock here, so it is a reg. It starts at 0.'],[/^reg .*rst = 1/,()=>'Reset is active from the beginning.'],
[/^reg /,()=>'An input of the design. It is reg because the testbench drives it.'],[/^wire /,()=>'An output of the design. It is wire because the design drives it.'],
[/^integer/,()=>'Loop counter.'],[/^(\w+) dut \(/,m=>`Places the design under test (dut). .name(signal) connects pins **by name**, so the order does not matter.`],
[/^always #5/,()=>'Flip the clock every 5 ns. One period is 10 ns, which is 100 MHz.'],[/^initial begin/,()=>'Runs once, from time 0. It is used in testbenches only.'],
[/^\$dumpfile/,()=>'Name of the waveform file. Open it with GTKWave.'],[/^\$dumpvars/,()=>'Record all signals inside tb.'],[/^\$monitor/,()=>'Print a line each time one of these signals changes. %b prints binary, %0t prints the time.'],
[/^#12 rst = 0/,()=>'Release reset after 12 ns, away from a clock edge.'],[/^for \(n/,()=>'Repeat the test for many input values.'],[/^@\(negedge clk\)/,()=>'Wait for the falling edge. Inputs then change in the middle of the cycle, safely away from the rising edge.'],
[/^\{.*\} = \$random/,()=>'Random value for all inputs together. $random gives 32 bits, and the lower ones are used.'],[/^\{.*\} = n/,()=>'Use the loop number as input, so every combination is tested once.'],
[/^r = ~s/,()=>'r can be 1 only when s is 0, so the forbidden case never occurs.'],[/= \$random;$/,()=>'Random input value.'],[/^#20 \$finish/,()=>'Wait 20 ns, then stop the simulation.'],[/^#\d+;$/,()=>'Wait, so that the outputs can settle and time moves on.'],[/#10;$/,()=>'Apply this legal input and wait 10 ns.']];
  for(const[re,f]of R)if(m=s.match(re))return f(m);return ''}

/* the test sees the code without comments */
const keysOf=code=>{const c=code.replace(/\/\/.*$/gm,'');return KEYS.filter(k=>k[0].test(c))};
const KEYS=[
[/\bmodule\b/,'module … endmodule','One block of hardware with a name and pins. Everything in Verilog lives inside a module.'],
[/\binput\b/,'input / output','Direction of a pin. Inputs come from outside, outputs are driven by this module.'],
[/\bwire\b/,'wire','A connection. It has no memory and must be driven all the time, by a gate, a module or assign.'],
[/\breg\b/,'reg','A variable that is written inside always or initial. The name is misleading: it becomes a flip-flop only in a clocked block.'],
[/\[\d+:\d+\]/,'[3:0]','A bus of 4 bits. Bit 3 is the most significant, bit 0 the least.'],
[/\bassign\b/,'assign','Continuous assignment. The left side follows the right side at all times, like a soldered wire.'],
[/always @\(\*\)/,'always @(*)','A procedural block for combinational logic. It runs again when any input of the block changes.'],
[/\bposedge\b/,'posedge','The moment a signal goes from 0 to 1.'],[/\bnegedge\b/,'negedge','The moment a signal goes from 1 to 0.'],
[/<=(?! ?\d+;)[^;]*;/,'<=  (non-blocking)','All right sides are read first, then all left sides change together. Use it in clocked blocks, because real flip-flops behave like this.'],
[{test:c=>c.split('\n').some(l=>!/^\s*(assign|wire|reg|localparam|parameter|for|module|genvar|integer|[:|])/.test(l)&&/[^<>=!]=[^=]/.test(l))},'=  (blocking)','Takes effect at once, before the next line. Use it in combinational always blocks.'],
[/\bbegin\b/,'begin … end','Groups several statements into one, like { } in C.'],
[/\bif\b/,'if / else','Chooses by a condition. In hardware it is a mux, and the first condition has priority.'],
[/\bcase\b/,'case … endcase','Compares one value with many options. In hardware it is a mux or a lookup table.'],[/\bcasez\b/,'casez','A case in which ? or z means "any value".'],
[/\bdefault\b/,'default','Used when no option matches. It avoids latches and catches illegal states.'],
[/\bfor\b/,'for','Repeats logic. The tool unrolls it into copies of hardware; it is not a loop in time.'],[/\binteger\b/,'integer','A 32-bit signed variable, used here for counting loops.'],
[/\bgenerate\b/,'generate / genvar','Creates several copies of modules, gates or always blocks when the design is built.'],
[/\bparameter\b/,'parameter','A constant that can be changed for each use of the module.'],[/\blocalparam\b/,'localparam','A constant for this module only, often a state name.'],
[/\b(and|or|not|xor|xnor|nand|buf)\s*(#\d)?\s*\w*(\[3:0\])?\s*\(/,'and, or, not, xor …','Gates that are built into Verilog. The **first** name in the brackets is always the output.'],
[/\d'b/,"4'b1010",'A number: 4 bits, b = binary. d = decimal, h = hex. Giving the size avoids width mistakes.'],
[/1'bx/,"1'bx",'Unknown value. It is useful in simulation to show an illegal case.'],
[/#\d/,'#1','A delay in time units. Simulation only; synthesis ignores it.'],
[/~/,'~','Inverts every bit.'],[/[^&]&[^&]/,'&  |  ^','AND, OR and XOR, bit by bit.'],
[/[=(?:^]\s*(~?[&|]|\^)\w+[\[;]/,'&a  |a  ^a','Reduction: combines all bits of **one** vector into a single bit.'],
[/&&/,'&&','Logical AND of two conditions. The result is one bit.'],
[/\?[^?:;]*:/,'c ? x : y','If c is 1 take x, else y. This is a 2:1 mux.'],
[/[^{]\{[^{}]*,|^\s*\{|assign \{/m,'{a, b}','Joins bits into one longer vector. It also works on the left side.'],[/\{\d\{/,'{4{m}}','Repeats a value, here 4 times.'],
[/<< |>> /,'<<  >>','Shifts left or right. Empty places are filled with 0.'],[/==/,'==','Compares two values and gives 1 if they are equal.'],
[/\+:/,'[start +: 4]','Selects 4 bits from a start position that may be a variable.'],
[/`timescale/,'`timescale','Time unit and precision for the simulation.'],[/\binitial\b/,'initial','Runs once at time 0. For testbenches.'],[/\$random/,'$random','A random 32-bit number.'],[/\$monitor/,'$monitor, $finish','System tasks: print changes, and end the simulation. All names with $ are for simulation.'],[/@\(negedge clk\);/,'@(…);','Wait here until that event happens.']];
