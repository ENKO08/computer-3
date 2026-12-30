// COE 363: recompute every trace answer and every number quoted in the worked examples with the engines.
import { DSA } from '../src/courses/dsa';
import * as B from '../src/courses/dsa/engine/bst';
import * as H from '../src/courses/dsa/engine/heap';
import * as SO from '../src/courses/dsa/engine/sort';
import * as HT from '../src/courses/dsa/engine/hash';
import * as G from '../src/courses/dsa/engine/graph';
import * as Q from '../src/courses/dsa/engine/search';
import * as STR from '../src/courses/dsa/engine/strings';
import * as S from '../src/courses/dsa/engine/lists';
import { structure, eq, ok, seqOf } from './check';
import { checkText } from '../src/kit/answers';

export function dsaTests() {
  structure(DSA);
  const P = Object.fromEntries(DSA.problems.map((p) => [p.id, p]));
  const want = (id: string, k = 0) => seqOf(P[id].fields![k]);
  const nums = (id: string, k = 0) => want(id, k).map(Number);
  const numAns = (id: string, k = 0) => (P[id].fields![k] as { answer: number }).answer;

  // the checker itself
  ok(checkText({ label: '', text: '5, 4, 8', mode: 'seq' }, '5 4 8') === true, 'seq: spaces accepted');
  ok(checkText({ label: '', text: '5, 4, 8', mode: 'seq' }, '5→4→8') === true, 'seq: arrows accepted');
  ok(checkText({ label: '', text: '5, 4, 8', mode: 'seq' }, '4, 5, 8') === false, 'seq: order matters');
  ok(checkText({ label: '', text: 'a, c', mode: 'set' }, 'C A') === true, 'set: any order');
  ok(checkText({ label: '', text: ['no'], mode: 'word' }, ' No ') === true, 'word: case and spaces ignored');

  // BSTs
  const T = B.fromKeys([45, 20, 60, 10, 30, 50, 70, 25, 55]);
  eq(B.preorder(T), nums('bst-pre'), 'bst-pre');
  eq(B.height(T), numAns('bst-height'), 'bst-height');
  eq(B.traceSearch(T, 55).slice(-1)[0].comparisons, numAns('bst-search'), 'bst-search');
  const miss = B.traceSearch(T, 35);
  const keyOf = (r: B.BNode | null, id: number) => B.nodes(r).find((n) => n.id === id)!.key;
  eq(miss.slice(-1)[0].path.map((id) => keyOf(T, id)), nums('bst-miss'), 'bst-miss path');
  eq(B.find(B.insert(T, 35), 30)!.right?.key, 35, 'bst-where: 35 is the right child of 30');
  eq(B.preorder(B.deleteKey(T, 20)), nums('bst-del-succ'), 'bst-del-succ');
  eq(B.levelorder(B.deleteKey(T, 60, 'pred')), nums('bst-del-pred'), 'bst-del-pred');
  eq(B.height(B.fromKeys(Array.from({ length: 15 }, (_, i) => i + 1))), numAns('bst-skew'), 'bst-skew');
  const hosp = B.fromKeys([5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702]);
  const h2 = B.deleteKey(hosp, 5041);
  eq(h2!.key, numAns('bst-exam'), 'bst-exam root');
  eq(B.inorder(h2), nums('bst-exam', 1), 'bst-exam in-order');
  // the delete trace ends with the same tree as the plain delete
  for (const k of [2045, 3127, 5041, 6150, 8473, 1234]) eq(B.inorder(B.traceDelete(hosp, k).root), B.inorder(B.deleteKey(hosp, k)), `traceDelete(${k}) agrees`);
  eq(B.inorder(B.traceDelete(hosp, 5041, 'pred').root), B.inorder(B.deleteKey(hosp, 5041, 'pred')), 'traceDelete pred agrees');
  // lesson numbers
  eq(B.inorder(hosp), [2045, 3127, 3999, 4388, 5041, 6150, 6702, 7290, 8473], 'hospital in-order');
  eq(B.preorder(hosp), [5041, 3127, 2045, 4388, 3999, 7290, 6150, 6702, 8473], 'hospital pre-order');
  eq(B.postorder(hosp), [2045, 3999, 4388, 3127, 6702, 6150, 8473, 7290, 5041], 'hospital post-order');
  eq(B.levelorder(hosp), [5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702], 'hospital level order');
  eq([B.height(hosp), B.leaves(hosp).length, B.depthOf(hosp, 6702)], [3, 4, 3], 'hospital height, leaves, depth(6702)');
  eq([B.traceSearch(hosp, 6702).slice(-1)[0].comparisons, B.traceSearch(hosp, 5000).slice(-1)[0].comparisons], [4, 3], 'hospital searches');
  eq(B.preorder(B.deleteKey(hosp, 3127)), [5041, 3999, 2045, 4388, 7290, 6150, 6702, 8473], 'delete 3127');
  eq(B.preorder(B.deleteKey(hosp, 5041)), [6150, 3127, 2045, 4388, 3999, 7290, 6702, 8473], 'delete 5041 successor');
  eq(B.preorder(B.deleteKey(hosp, 5041, 'pred')), [4388, 3127, 2045, 3999, 7290, 6150, 6702, 8473], 'delete 5041 predecessor');
  let n2 = B.fromKeys([11, 9, 17, 5, 10, 13, 19, 12, 18, 7, 15]);
  for (const k of [5, 10, 11]) n2 = B.deleteKey(n2, k);
  eq(B.preorder(n2), [12, 9, 7, 17, 13, 15, 19, 18], 'notes deletions 5, 10, 11');

  // heaps
  eq(H.buildByInsert([12, 7, 25, 3, 18, 30], 'max'), nums('hp-build'), 'hp-build');
  eq(H.traceBuildByInsert([12, 7, 25, 3, 18, 30], 'max').swaps, numAns('hp-swaps'), 'hp-swaps');
  eq(H.buildHeap([9, 4, 7, 1, 8, 2], 'min'), nums('hp-bottomup'), 'hp-bottomup');
  eq(H.deleteRoot([50, 30, 40, 10, 20, 35], 'max'), nums('hp-delmax'), 'hp-delmax');
  eq(H.parent(17), numAns('hp-parent'), 'hp-parent');
  ok(H.isHeap([10, 20, 15, 30, 25, 18, 16], 'min'), 'hp-check is a min-heap');
  const built = H.buildHeap([4, 10, 3, 5, 1], 'max');
  eq([...H.deleteRoot(built, 'max'), built[0]], nums('hp-sort1'), 'hp-sort1');
  const er = [35, 33, 42, 10, 14, 19, 27, 44, 26, 31];
  const maxIns = H.buildByInsert(er, 'max');
  eq(maxIns, [44, 42, 35, 33, 31, 19, 27, 10, 26, 14], 'triage max by insertion');
  eq(H.traceBuildByInsert(er, 'max').swaps, 5, 'triage max insertion swaps');
  eq(H.buildHeap(er, 'max'), [44, 35, 42, 33, 31, 19, 27, 10, 26, 14], 'triage max bottom-up');
  eq(H.traceBuild(er, 'max').swaps, 4, 'triage max bottom-up swaps');
  eq(H.buildByInsert(er, 'min'), [10, 14, 19, 26, 31, 42, 27, 44, 35, 33], 'print jobs min by insertion');
  eq(H.traceBuildByInsert(er, 'min').swaps, 7, 'min insertion swaps');
  eq(H.insertKey(H.buildByInsert(er, 'min'), 12, 'min'), [10, 12, 19, 26, 14, 42, 27, 44, 35, 33, 31], 'min insert 12');
  const d1 = H.deleteRoot(maxIns, 'max');
  eq(d1, [42, 33, 35, 26, 31, 19, 27, 10, 14], 'delete max once');
  eq(H.deleteRoot(d1, 'max'), [35, 33, 27, 26, 31, 19, 14, 10], 'delete max twice');
  const i50 = H.insertKey(maxIns, 50, 'max');
  eq(i50, nums('hp-exam'), 'hp-exam insert');
  eq(H.deleteRoot(i50, 'max'), nums('hp-exam', 1), 'hp-exam delete');
  eq(H.traceDeleteAt(maxIns, 3, 'max').a, [44, 42, 35, 26, 31, 19, 27, 10, 14], 'delete index 3');
  eq(H.insertKey([1, 2, 3, 4, 5], 2, 'min'), [1, 2, 2, 4, 5, 3], 'notes insert 2');
  eq(H.deleteRoot([1, 2, 2, 4, 5, 3], 'min'), [2, 3, 2, 4, 5], 'notes delete root');
  const hs = H.traceHeapSort([35, 33, 42, 10, 14, 19, 27]);
  eq(hs.a, [10, 14, 19, 27, 33, 35, 42], 'heap sort result');
  const rows = hs.steps.filter((s) => s.msg.startsWith('Sorted') || /^The root \d+ is the largest/.test(s.msg)).map((s) => s.a);
  eq(rows.slice(1, 7), [[35, 33, 27, 10, 14, 19, 42], [33, 19, 27, 10, 14, 35, 42], [27, 19, 14, 10, 33, 35, 42], [19, 10, 14, 27, 33, 35, 42], [14, 10, 19, 27, 33, 35, 42], [10, 14, 19, 27, 33, 35, 42]], 'heap sort rows in the lesson');
  for (const k of ['max', 'min'] as const) for (let t = 0; t < 30; t++) {
    const a = Array.from({ length: 1 + (t % 12) }, () => Math.floor(Math.random() * 50));
    ok(H.isHeap(H.buildHeap(a, k), k) && H.isHeap(H.buildByInsert(a, k), k), `random ${k}-heap builds`);
  }

  // sorting
  const last = (st: SO.SStep[]) => st[st.length - 1];
  const bub = SO.bubble([5, 1, 4, 2, 8]);
  eq(bub.find((s) => s.msg.startsWith('End of pass 1'))!.a, nums('so-bubble1'), 'so-bubble1');
  eq(last(bub).moves, numAns('so-bubbleswaps'), 'so-bubbleswaps');
  eq(SO.insertion([9, 7, 5, 11, 12, 2]).filter((s) => s.msg.startsWith('Drop'))[2].a, nums('so-insert'), 'so-insert');
  eq(SO.selection([64, 25, 12, 22, 11]).filter((s) => s.sw)[1].a, nums('so-select'), 'so-select');
  const mg = SO.merge([38, 27, 43, 3, 9, 82, 10]).filter((s) => s.msg.startsWith('Merged'));
  eq(mg[mg.length - 2].a.slice(4), nums('so-merge', 1), 'so-merge right half');
  eq(mg[2].a.slice(0, 4), nums('so-merge', 0), 'so-merge left half');
  eq(SO.quick([30, 12, 45, 7, 50, 21]).find((s) => s.msg.startsWith('The pointers meet'))!.a, nums('so-quick-slides'), 'so-quick-slides');
  eq(SO.quickCode([30, 12, 45, 7, 50, 21]).find((s) => s.msg.startsWith('left ≥ right'))!.a, nums('so-quick-code'), 'so-quick-code');
  eq(SO.quick([25, 7, 27, 15, 18, 30]).find((s) => s.msg.startsWith('The pointers meet'))!.a, [18, 7, 15, 25, 27, 30], 'slides partition');
  eq(SO.quickCode([25, 7, 27, 15, 18, 30]).find((s) => s.msg.startsWith('left ≥ right'))!.a, [15, 7, 18, 25, 27, 30], 'code partition');
  eq(SO.bubble([29, 10, 14, 37, 13]).filter((s) => s.msg.startsWith('End of pass')).map((s) => s.a), [[10, 14, 29, 13, 37], [10, 14, 13, 29, 37], [10, 13, 14, 29, 37]], 'bubble worked passes');
  eq(last(SO.bubble([29, 10, 14, 37, 13])).moves, 5, 'bubble worked swaps');
  for (const name of Object.keys(SO.SORTS) as SO.SortName[]) for (let t = 0; t < 25; t++) {
    const a = Array.from({ length: 1 + (t % 11) }, () => Math.floor(Math.random() * 40));
    eq(last(SO.SORTS[name](a)).a, [...a].sort((x, y) => x - y), `${name} sorts random input ${t}`);
  }

  // hashing
  eq(HT.hashOf('157', 13, 'mod').h, numAns('ha-mod'), 'ha-mod');
  eq(HT.hashOf('0563378812', 7, 'fold').h, numAns('ha-fold'), 'ha-fold');
  const lin = HT.traceInserts([18, 41, 22, 44, 59, 32, 31, 73].map((k) => ({ key: String(k) })), 13, 'mod', 'linear').table;
  eq([lin.findIndex((e) => e?.key === '31'), lin.findIndex((e) => e?.key === '73')], [numAns('ha-linear'), numAns('ha-linear', 1)], 'ha-linear');
  const quad = HT.traceInserts([54, 26, 93, 17, 77, 31, 44, 55, 20].map((k) => ({ key: String(k) })), 11, 'mod', 'quadratic').table;
  eq(quad.findIndex((e) => e?.key === '20'), numAns('ha-quad'), 'ha-quad');
  eq(HT.h2(44, 7), numAns('ha-double'), 'ha-double');
  const book = HT.traceInserts(HT.PHONEBOOK, 7, 'fold', 'chain').chains.map((c) => c.map((e) => e.label));
  eq(book, [['Alima Abdul', 'Maku Gyimah'], ['Gifty Doe', 'Yaw Barima'], ['Adwoa Asam'], ['Kofi Manu'], ['Isa Musah'], ['Kwame Andoh'], ['Joe Boye']], 'phone book matches the slide');
  eq([HT.hashOf('4365554601', 11, 'fold').h, HT.hashOf('4365554601', 11, 'fold-rev').h], [1, 10], 'folding example');
  const lp = HT.traceInserts([54, 26, 93, 17, 77, 31, 44, 55, 20].map((k) => ({ key: String(k) })), 11, 'mod', 'linear').table.map((e) => e?.key ?? '-');
  eq(lp.join(' '), '77 44 55 20 26 93 17 - - 31 54', 'linear probing worked example');

  // graphs
  const campus = G.GRAPHS[2];
  eq(G.bfs(campus, 'A').slice(-1)[0].visited, want('gr-bfs'), 'gr-bfs');
  eq(G.dfs(campus, 'A').slice(-1)[0].visited, want('gr-dfs'), 'gr-dfs');
  const notesG = G.GRAPHS[0];
  eq(notesG.edges.filter(([, v]) => v === 'd').map(([u]) => u).sort(), want('gr-list'), 'gr-list');
  eq(G.adjMatrix(campus).flat().filter((x) => x).length, 16, 'campus matrix ones');

  // searching and strings
  const A = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91];
  eq(Q.binary(A, 72).filter((s) => s.tag === 'mid').map((s) => s.mid), nums('se-mids'), 'se-mids');
  eq(Q.binaryWorst(1e6), numAns('se-million'), 'se-million');
  eq(Q.ordered([1, 5, 12, 19, 30, 45], 20).slice(-1)[0].comps, numAns('se-ordered'), 'se-ordered');
  eq(STR.bruteForce('ABABABC', 'ABC').slice(-1)[0].comps, numAns('se-brute'), 'se-brute');
  eq(31415 % 13, numAns('se-rk'), 'se-rk');
  eq(STR.tstCount(STR.tst(['cat', 'cap', 'can'])), numAns('se-tst'), 'se-tst');
  eq([Q.binary(A, 23).slice(-1)[0].comps, Q.binary(A, 60).slice(-1)[0].comps, Q.binaryWorst(10)], [3, 3, 4], 'binary search worked example');
  eq(STR.bruteForce('AABAACAADAABAABA', 'DAAB').slice(-1)[0].comps, 12, 'brute force DAAB');
  eq([STR.tstCount(STR.tst(['boats', 'boat', 'bat', 'bats'])), STR.trieCount(STR.trie(['boats', 'boat', 'bat', 'bats']))], [8, 9], 'TST and trie sizes');
  ok(['boats', 'boat', 'bat', 'bats'].every((w) => STR.tstHas(STR.tst(['boats', 'boat', 'bat', 'bats']), w)) && !STR.tstHas(STR.tst(['boats']), 'boa'), 'TST lookups');

  // stacks
  eq(S.postfixValue('8 2 3 * + 4 -'), numAns('sq-postfix'), 'sq-postfix');
  eq(S.postfixValue('5 1 2 + 4 * + 3 -'), numAns('sq-exam'), 'sq-exam value');
  eq(Math.max(...S.postfix('5 1 2 + 4 * + 3 -').map((s) => s.stack.length)), numAns('sq-exam', 1), 'sq-exam depth');
  ok(!!S.balanced('{([])[}').slice(-1)[0].bad, 'sq-brackets not balanced');
  ok(!!S.balanced('{(a+b)*[c-d]}').slice(-1)[0].ok, 'balanced example');
  eq(S.postfixValue('6 2 / 3 - 4 2 * +'), 8, 'stacks worked postfix');
}
