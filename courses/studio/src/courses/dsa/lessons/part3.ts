import type { Lesson } from '../../../kit/types';

export const PART3: Lesson[] = [
  {
    id: 'trees',
    part: 3,
    nav: 'Trees and binary trees',
    title: 'Trees and binary trees: the vocabulary and the shapes',
    short: 'Root, leaf, depth, height, size; full, complete, perfect and balanced trees; how many nodes fit.',
    source: 'Introduction to Trees',
    minutes: 18,
    prereq: ['linked-lists'],
    plain: 'A tree is a family tree turned upside down: one ancestor at the top (the **root**), children below, and people with no children at the bottom (the **leaves**). In a **binary** tree nobody has more than two children. Most of this lesson is learning the words, because every later lesson uses them.',
    body: String.raw`
## From lists to trees

A linked-list node points to **one** next node. A **tree** node can point to **several**. That turns a line into a hierarchy — the shape of folders on a disk, a company's reporting lines, or the chapters, sections and subsections of a book. Trees are for structure: if all you need is order, a list or queue is simpler.

## The vocabulary

Use the explorer to check each word on the tree from the notes.

@widget tree-terms

| Term | Meaning | In the notes' tree |
|---|---|---|
| **root** | the one node with no parent | A |
| **edge** | a link from a parent to a child | A–B, B–D, … |
| **leaf** | a node with no children | E, F, G, H, I |
| **siblings** | children of the same parent | B and C; D and E |
| **ancestor / descendant** | $p$ is an ancestor of $q$ if $p$ is on the path from the root to $q$ | A, B and D are ancestors of H |
| **level** | all nodes at the same depth (the root is level 0) | D, E, F, G are level 2 |
| **depth** of a node | edges from the root down to it | depth(G) = 2 (A–C–G) |
| **height** of a node | edges from it down to its deepest leaf | height(B) = 2 (B–D–H) |
| **size** of a node | number of nodes in its subtree, itself included | size(C) = 3 |
| **height of the tree** | height of the root | 3 (A–B–D–H) |

:::key Depth looks up, height looks down
Depth counts edges **up** to the root; height counts edges **down** to the deepest leaf. For a single node they can differ (B has depth 1, height 2), but for the whole tree the maximum depth equals the height. A tree with only a root has height 0.
:::

## Binary trees

A **binary tree** allows each node **at most two** children, called left and right. It is either empty, or a root with two disjoint binary trees under it: the **left subtree** and the **right subtree**. That recursive definition is why so many tree algorithms are short recursive functions.

\`\`\`python
class TreeNode:
    def __init__(self, data):
        self.data = data
        self.left = None
        self.right = None
\`\`\`

A tree where every node has only one child is a **skew** tree — really a linked list drawn diagonally (left skew, right skew).

## Four shapes worth naming

| Shape | Rule |
|---|---|
| **Full** | every node has 0 or 2 children — never exactly one |
| **Complete** | every level is full except possibly the last, and the last level fills **from the left** |
| **Perfect** | every internal node has 2 children and **all leaves are on the same level** |
| **Balanced** | at every node, the heights of the left and right subtrees differ by at most 1 |

A perfect tree is full, complete and balanced at once. A complete tree is always balanced. Build your own shapes and watch the four labels change:

@widget tree-types

:::note A clash of names
Some books, and one of the slides, use "full" for what the table above calls **perfect** (every level completely filled). Read the question carefully: if it says the tree has $2^{h+1}-1$ nodes, it means every level is full.
:::

## Counting nodes

Level $k$ of a binary tree holds at most $2^k$ nodes. Add the levels $0$ to $h$:

$$1 + 2 + 4 + \dots + 2^h = 2^{h+1} - 1$$

- A **perfect** tree of height $h$ has exactly $2^{h+1}-1$ nodes, of which $2^h$ are leaves.
- A **complete** tree of height $h$ has between $2^h$ (one node on the last level) and $2^{h+1}-1$ nodes.
- Any binary tree with $n$ nodes has $n+1$ **null links** — $2n$ child pointers, of which only $n-1$ are used (one per edge).

Turning the first bullet round: a perfect tree with $n$ nodes has height $\log_2(n+1) - 1$, so **height grows like $\log n$**. That fact makes balanced trees fast.

## Trees with many children

A **generic (N-ary) tree** can give a node any number of children. Reserving one pointer per possible child wastes memory (a node with one child still carries six empty pointers if the worst case is six). The fix is the **first-child / next-sibling** representation: each node keeps a pointer to its first child and one to its next sibling — just two pointers, for any number of children.

\`\`\`python
class TreeNode:
    def __init__(self, data):
        self.data = data
        self.firstChild = None
        self.nextSibling = None
\`\`\`
`,
    visual: { widget: 'tree-types', title: 'Build a binary tree and classify it', blurb: 'Add and remove nodes and see at once whether the tree is full, complete, perfect or balanced, with its height, its leaves and the bounds on its size.' },
    worked: String.raw`
:::example Question
A binary tree has root P. P's children are Q (left) and R (right). Q has children S and T; R has only a right child U; T has a left child V.

**(a)** Name the leaves, the siblings of S, and the ancestors of V.
**(b)** Give the depth and height of Q, the height of the tree and the size of R.
**(c)** Is the tree full? complete? perfect? balanced? Justify each.
**(d)** How many null links does it have?
**(e)** What is the largest number of nodes a binary tree of this height can have?
:::

:::solution (a) Relations
Leaves: **S, V, U**. The sibling of S is **T**. The ancestors of V are **P, Q, T**.
:::

:::solution (b) Measurements
depth(Q) = 1; height(Q) = 2 (Q–T–V); height of the tree = 3 (P–Q–T–V); size(R) = 2 (R and U).
:::

:::solution (c) Shape
- **Not full:** R and T each have exactly one child.
- **Not complete:** R has no left child but has a right child, so level 2 does not fill from the left.
- **Not perfect:** the leaves are on different levels.
- **Balanced?** At P: height(Q) = 2, height(R) = 1, difference 1 ✓. At Q: height(S) = 0, height(T) = 1 ✓. At R: left empty (height −1), right U (0) ✓. At T: V (0) and empty (−1) ✓. **Yes, balanced.**
:::

:::solution (d) Null links
There are 7 nodes, so $n + 1 = 8$ null links. Check: P 0, Q 0, R 1, S 2, T 1, U 2, V 2 → 8 ✓.
:::

:::solution (e) Maximum size
Height 3 allows $2^{3+1} - 1 = 15$ nodes.
:::
`,
    quiz: [
      { q: 'In the notes’ tree (A; B, C; D, E, F, G; H, I under D), what is the height of B?', o: ['1', '2', '3', '0'], a: 1, w: 'The longest path down from B is B–D–H: 2 edges.' },
      { q: 'A complete binary tree…', o: ['has every node with 0 or 2 children', 'fills every level, the last one from the left', 'has all leaves at the same level', 'must have an odd number of nodes'], a: 1, w: 'Complete = no gaps in level order; the last level fills left to right.' },
      { q: 'How many nodes does a perfect binary tree of height 4 have?', o: ['16', '31', '15', '32'], a: 1, w: '$2^{4+1} - 1 = 31$.' },
      { q: 'A binary tree has 20 nodes. How many null child links does it have?', o: ['20', '19', '21', '40'], a: 2, w: 'Always n + 1: 40 pointers, 19 of them used by edges.' },
      { q: 'Why use the first-child / next-sibling representation for a generic tree?', o: ['It makes searching faster', 'Each node needs only two pointers, whatever its number of children', 'It keeps the tree balanced', 'It sorts the children'], a: 1, w: 'It avoids reserving a pointer for every possible child.' },
    ],
    exam: String.raw`
- Depth and height questions are easy marks — count **edges**, not nodes, unless the question says otherwise.
- When you classify a tree, justify each "no" with the node that breaks the rule.
- Memorise $2^{h+1}-1$ (most nodes), $2^h$ (nodes on level $h$ and leaves of a perfect tree), $n+1$ (null links).
`,
    practice: 'trees',
  },
  {
    id: 'traversals',
    part: 3,
    nav: 'Tree traversals',
    title: 'Traversals: pre-order, in-order, post-order and level order',
    short: 'Three recursive orders that differ only in where the visit happens, plus level order with a queue.',
    source: 'Introduction to Trees · Traversing a Binary Tree',
    minutes: 15,
    prereq: ['trees'],
    plain: 'To visit every node of a tree you have a choice at each node: deal with the node **before** its children (pre-order), **between** its left and right children (in-order), or **after** both (post-order). Same walk, different moment for writing the node down.',
    body: String.raw`
## One walk, three moments

Every depth-first traversal walks the tree the same way: go into the left subtree, come back, go into the right subtree, come back. The only difference is **when the node itself is visited**:

| Traversal | Order | The visit happens… |
|---|---|---|
| **Pre-order** | Root, Left, Right | on arrival, before either child |
| **In-order** | Left, Root, Right | between the two subtrees |
| **Post-order** | Left, Right, Root | after both subtrees are finished |

:::pair
\`\`\`python Pre-order
def preOrderTraversal(node):
    if node is None:
        return
    print(node.data, end=", ")
    preOrderTraversal(node.left)
    preOrderTraversal(node.right)
\`\`\`
\`\`\`python In-order
def inOrderTraversal(node):
    if node is None:
        return
    inOrderTraversal(node.left)
    print(node.data, end=", ")
    inOrderTraversal(node.right)
\`\`\`
:::

\`\`\`python Post-order
def postOrderTraversal(node):
    if node is None:
        return
    postOrderTraversal(node.left)
    postOrderTraversal(node.right)
    print(node.data, end=", ")
\`\`\`

The print line moves; nothing else changes. Each node is visited once, so all three are $O(n)$.

@widget traversal

## The notes' example

The tree has root R; R's children are A and B; A's are C and D; B's are E and F; F has a left child G.

- **Pre-order:** R, A, C, D, B, E, F, G
- **In-order:** C, A, D, R, E, B, G, F
- **Post-order:** C, D, A, E, G, F, B, R

:::tip The flag trick for tracing by hand
Draw a line hugging the outside of the tree, starting left of the root and going anticlockwise round every node. Pre-order lists a node when the line passes its **left** side, in-order when it passes **underneath**, post-order when it passes its **right** side. It reproduces the recursion without thinking about the stack.
:::

## Level order

**Level-order** (breadth-first) traversal visits the tree level by level, left to right: R, A, B, C, D, E, F, G for the tree above. It is not recursive — it uses a **queue**: dequeue a node, visit it, enqueue its children.

\`\`\`python
from collections import deque

def levelOrder(root):
    q = deque([root] if root else [])
    while q:
        node = q.popleft()
        print(node.data, end=", ")
        if node.left: q.append(node.left)
        if node.right: q.append(node.right)
\`\`\`

## What each order is good for

- **In-order** of a binary search tree gives the keys **in sorted order** — next lesson.
- **Pre-order** copies a tree: visiting the root first means you can create each node before its children.
- **Post-order** frees or evaluates a tree: children are handled before their parent. Evaluating an expression tree bottom-up is post-order.
- **Level order** finds the shallowest nodes first.

:::example Expression trees
The tree with root ×, left child + (over 3 and 4) and right child − (over 5 and 2) stands for $(3+4)\times(5-2)$. Pre-order gives the prefix form \`× + 3 4 − 5 2\`, in-order the familiar infix \`3 + 4 × 5 − 2\` (brackets needed!), and post-order the postfix \`3 4 + 5 2 − ×\` — exactly what the stack evaluator in the Stacks lesson reads.
:::

## Two auxiliary operations

\`\`\`python
def size(node):          # number of nodes
    return 0 if node is None else 1 + size(node.left) + size(node.right)

def height(node):        # edges on the longest path down; -1 for an empty tree
    return -1 if node is None else 1 + max(height(node.left), height(node.right))
\`\`\`
Both visit every node once: $O(n)$. These are the lab tasks in the notes.
`,
    visual: { widget: 'traversal', title: 'Traversal animator', blurb: 'Watch each traversal visit the nodes, with the call stack and the output building up — on the notes’ tree, an expression tree and a BST.' },
    worked: String.raw`
:::example Question
The hospital BST from the next lesson has root 5041; its left child is 3127 (with children 2045 and 4388, and 4388 has a left child 3999); its right child is 7290 (with children 6150 and 8473, and 6150 has a right child 6702).

**(a)** Write its pre-order, in-order and post-order traversals.
**(b)** Write its level-order traversal and give the contents of the queue just after 3127 is visited.
**(c)** A tree has pre-order **A, B, D, E, C, F** and in-order **D, B, E, A, F, C**. Draw it.
:::

:::solution (a) Depth-first orders
- Pre-order: 5041, 3127, 2045, 4388, 3999, 7290, 6150, 6702, 8473
- In-order: 2045, 3127, 3999, 4388, 5041, 6150, 6702, 7290, 8473 — sorted, as it must be for a BST
- Post-order: 2045, 3999, 4388, 3127, 6702, 6150, 8473, 7290, 5041
:::

:::solution (b) Level order
5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702.
After visiting 5041 the queue is [3127, 7290]. Visiting 3127 dequeues it and enqueues its children: the queue is **[7290, 2045, 4388]**.
:::

:::solution (c) Rebuilding a tree
1. The first pre-order item is the root: **A**.
2. In the in-order list, everything left of A (D, B, E) is the left subtree, everything right (F, C) the right subtree.
3. Left subtree: its pre-order is B, D, E, so its root is **B**, with D on its left and E on its right.
4. Right subtree: pre-order C, F, so its root is **C**; in-order F, C puts F on C's **left**.

So A has children B and C; B has children D and E; C has a left child F.
:::
`,
    quiz: [
      { q: 'Which traversal visits the root first?', o: ['in-order', 'pre-order', 'post-order', 'level order and post-order'], a: 1, w: 'Pre-order: Root, Left, Right.' },
      { q: 'For the tree R(A(C, D), B(E, F(G, –))), the post-order is…', o: ['C, D, A, E, G, F, B, R', 'C, A, D, R, E, B, G, F', 'R, A, C, D, B, E, F, G', 'C, D, E, G, A, F, B, R'], a: 0, w: 'Left subtree (C, D, A), right subtree (E, G, F, B), then R.' },
      { q: 'Which traversal of a binary search tree lists the keys in increasing order?', o: ['pre-order', 'post-order', 'in-order', 'level order'], a: 2, w: 'Everything left of a node is smaller and everything right is larger, so Left–Root–Right is sorted.' },
      { q: 'Level-order traversal is implemented with…', o: ['a stack', 'a queue', 'recursion only', 'a hash table'], a: 1, w: 'A queue makes the nodes come out level by level.' },
      { q: 'The time complexity of any of these traversals on n nodes is…', o: ['$O(\\log n)$', '$O(n)$', '$O(n\\log n)$', '$O(n^2)$'], a: 1, w: 'Each node is visited exactly once.' },
    ],
    exam: String.raw`
- Write traversals as a comma-separated list, and **check the length** — it must equal the number of nodes.
- For reconstruction questions: pre-order (or post-order) gives the root; the in-order list splits left from right. You need in-order plus one of the others.
- If the tree is a BST, in-order must come out sorted — a free check on your answer.
`,
    practice: 'trees',
  },
  {
    id: 'bst-1',
    part: 3,
    nav: 'Binary search trees I: search and insert',
    title: 'Binary search trees I: searching and inserting',
    short: 'One promise at every node — smaller left, larger right — and why each comparison throws away a whole subtree.',
    source: 'BSTs & Heaps · Binary Search Trees',
    minutes: 24,
    prereq: ['traversals'],
    plain: 'A binary search tree is a family tree with one strict rule: everyone in your **left** branch is smaller than you, everyone in your **right** branch is bigger. So when you look for a number you only ever have one way to go at each node, like playing "higher or lower". Adding a number means looking for it, failing, and putting it where the search fell off the tree.',
    body: String.raw`
## The BST property

A **binary search tree** (BST) is a binary tree in which, **at every node**:

- every key in the **left subtree** is **smaller** than the node's key, and
- every key in the **right subtree** is **larger**,

and both subtrees are themselves BSTs. The node structure is the ordinary binary-tree node — only the *data* is arranged differently.

\`\`\`python
class BinarySearchTreeNode:
    def __init__(self, data):
        self.data = data
        self.left = None
        self.right = None
\`\`\`

:::warn "Smaller than its parent" is not enough
The rule is about whole **subtrees**, not just parent and child. In the notes' incorrect example, 3 has right child 6, and 6 has left child 2. The pair 6–2 looks fine (2 < 6), but 2 sits in 3's **right** subtree while being smaller than 3 — so the tree is not a BST.
:::

### A better way to check: every node has an allowed range

Walk down from the root carrying an interval. The root may hold anything: $(-\infty, \infty)$. Going **left** from a node with key $k$ narrows the upper end to $k$; going **right** narrows the lower end to $k$. A tree is a valid BST exactly when every key falls inside its interval. In the incorrect example, 6's left child must lie in $(3, 6)$ — and 2 does not.

\`\`\`python
def is_bst(node, lo=float("-inf"), hi=float("inf")):
    if node is None:
        return True
    if not (lo < node.data < hi):
        return False
    return is_bst(node.left, lo, node.data) and is_bst(node.right, node.data, hi)
\`\`\`

## Searching: higher or lower

Start at the root. If the key matches, stop. If it is smaller, the BST property says it can only be in the **left** subtree — the whole right subtree is ruled out in one comparison. If larger, go right. If you step onto a null link, the key is not in the tree.

:::pair
\`\`\`python Recursive search (notes)
def find_recursive(root, data):
    if root is None:
        return None
    if data < root.data:
        return find_recursive(root.left, data)
    elif data > root.data:
        return find_recursive(root.right, data)
    return root
\`\`\`
\`\`\`python Iterative search (notes)
def find_iterative(root, data):
    while root:
        if data == root.data:
            return root
        elif data > root.data:
            root = root.right
        else:
            root = root.left
    return None
\`\`\`
:::

\`\`\`pseudo The same search in pseudocode
FUNCTION Search(root, key)
    SET node ← root
    WHILE node ≠ NULL DO
        IF key = node.key THEN
            RETURN node
        ELSE IF key < node.key THEN
            SET node ← node.left
        ELSE
            SET node ← node.right
        END IF
    END WHILE
    RETURN NULL
END FUNCTION
\`\`\`

:::key Cost = depth + 1
A search makes one comparison per level it passes through. Finding a key at depth $d$ costs $d + 1$ comparisons; the worst case is the height plus one. So a search is $O(h)$ — and how big $h$ is depends entirely on the **shape** of the tree.
:::

## Inserting: a search that fails on purpose

To insert a key, search for it. If it is found, a BST stores each key once, so nothing changes. Otherwise the search ends at a null link — and **that link is exactly where the key belongs**. Attach a new leaf there. New keys always arrive as **leaves**; existing nodes never move.

\`\`\`python
def insert(node, key):
    if node is None:
        return BinarySearchTreeNode(key)   # the empty link: new leaf here
    if key < node.data:
        node.left = insert(node.left, key)
    elif key > node.data:
        node.right = insert(node.right, key)
    return node                            # equal keys are ignored
\`\`\`

## Example: a hospital's patient index

St. Mary's emergency ward files patient records by ID in a BST. Patients arrive in this order: **5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702**. Press *First step* then *Play* to watch each one find its place, or type an ID and press *Search*:

@widget bst | hospital

Some things to notice while it builds:

1. **The first key becomes the root forever.** 5041 decides which side every later ID goes.
2. **Each insertion is a search.** 3999 goes left of 5041, right of 3127, left of 4388 — three decisions, three levels.
3. **Reading in-order sorts the IDs.** Left subtree, node, right subtree: 2045, 3127, 3999, 4388, 5041, 6150, 6702, 7290, 8473. The receptionist gets an alphabetical-style list for free.
4. **The smallest ID is the leftmost node, the largest the rightmost.** Keep going left from the root until there is no left child: that is the minimum (2045). Keep going right for the maximum (8473). Both cost $O(h)$.

\`\`\`python
def find_min(root):
    if root is None:
        return None
    while root.left is not None:
        root = root.left
    return root
\`\`\`

## Shape follows arrival order

The same nine IDs inserted in **increasing** order would give a tree where every node has only a right child — a right **skew** tree of height 8. Searching it is no better than scanning a list: $O(n)$. Inserted in the order above, the height is only 3. Same data, different arrival order, very different speed. Try the *Sorted arrivals* preset in the lab.

:::example Thinking tool — a search is a sequence of decisions
For any key, write down the decisions: "6702 > 5041 → right; 6702 < 7290 → left; 6702 > 6150 → right; found." That sentence *is* the trace an exam asks for, and it shows the number of comparisons at a glance.
:::
`,
    visual: { widget: 'bst', arg: 'hospital', title: 'BST lab: patient IDs', blurb: 'Build the tree from the hospital’s arrivals, then search for an ID and watch the path, the comparisons and the matching line of code. Switch between Python and pseudocode.' },
    worked: String.raw`
:::example Exam-style question
Patient IDs arrive at St. Mary's in the order **5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702** and are inserted into an empty BST.

**(a)** Draw the BST after all nine insertions.
**(b)** Give the height of the tree, the number of leaves and the depth of 6702.
**(c)** Write the in-order traversal. What useful list does it give the ward?
**(d)** Trace the search for 6702 and for 5000, stating each comparison. How many comparisons does each need?
**(e)** Where would 5000 be inserted?
**(f)** Explain what happens to the search cost if the IDs had arrived in increasing order.
:::

:::solution (a) Building the tree
| insert | path | placed |
|---|---|---|
| 5041 | empty tree | root |
| 3127 | < 5041 | left of 5041 |
| 7290 | > 5041 | right of 5041 |
| 2045 | < 5041, < 3127 | left of 3127 |
| 4388 | < 5041, > 3127 | right of 3127 |
| 6150 | > 5041, < 7290 | left of 7290 |
| 8473 | > 5041, > 7290 | right of 7290 |
| 3999 | < 5041, > 3127, < 4388 | left of 4388 |
| 6702 | > 5041, < 7290, > 6150 | right of 6150 |

\`\`\`text
              5041
           /        \
       3127          7290
       /   \         /    \
    2045   4388   6150    8473
           /         \
        3999         6702
\`\`\`
:::

:::solution (b) Measurements
Height **3** (for example 5041–3127–4388–3999). Leaves: 2045, 3999, 6702, 8473 — **4 leaves**. Depth of 6702: **3**.
:::

:::solution (c) In-order
2045, 3127, 3999, 4388, 5041, 6150, 6702, 7290, 8473 — every patient **sorted by ID**, ready to print.
:::

:::solution (d) Searches
**6702:** 6702 > 5041 → right; 6702 < 7290 → left; 6702 > 6150 → right; 6702 = 6702 → **found, 4 comparisons**.
**5000:** 5000 < 5041 → left; 5000 > 3127 → right; 5000 > 4388 → right — 4388 has no right child, so **5000 is not in the tree, after 3 comparisons**.
:::

:::solution (e) Inserting 5000
Exactly where the failed search stopped: as the **right child of 4388**.
:::

:::solution (f) Sorted arrivals
Each new ID is larger than all before it, so it always goes right: the tree becomes a chain (right skew) of height 8. Searching for the last ID then takes 9 comparisons — the same as a linear scan. In general a BST search is $O(h)$: about $\log_2 n$ for a well-shaped tree, but $n$ for a skew one.
:::
`,
    quiz: [
      { q: 'Which of these is a valid BST?', o: ['root 8, left 3, left’s right child 9', 'root 8, left 3, left’s right child 6', 'root 8, right 12, right’s left child 7', 'root 8, left 10'], a: 1, w: '6 is in 8’s left subtree (so < 8) and in 3’s right subtree (so > 3): valid. 9 and 7 break the rule for 8.' },
      { q: 'In the hospital BST, how many comparisons does a search for 3999 take?', o: ['2', '3', '4', '9'], a: 2, w: '5041 → 3127 → 4388 → 3999: depth 3, so 4 comparisons.' },
      { q: 'Where does a new key always go in a BST?', o: ['at the root', 'as a new leaf where the search for it fails', 'next to the largest key', 'into the shallowest free spot'], a: 1, w: 'Insertion is a failed search; the empty link is the spot.' },
      { q: 'The minimum key of a BST is found by…', o: ['going right until there is no right child', 'going left until there is no left child', 'an in-order traversal only', 'checking every leaf'], a: 1, w: 'Everything smaller is always to the left.' },
      { q: 'Keys 10, 20, 30, 40, 50 are inserted in that order. The height of the BST is…', o: ['2', '3', '4', '5'], a: 2, w: 'Each key goes right of the last: a chain of 5 nodes has height 4.' },
    ],
    exam: String.raw`
- Show **every comparison** on the way down ("6702 > 5041 → right"), not just the final tree.
- Count comparisons as depth + 1 for a successful search; for an unsuccessful one, the number of nodes on the path.
- Check your drawing with an in-order traversal: it must be sorted. If it is not, a key went the wrong way.
- Duplicate keys: say what your tree does (usually ignore them, or keep a count).
`,
    practice: 'bst',
  },
  {
    id: 'bst-2',
    part: 3,
    nav: 'Binary search trees II: delete and balance',
    title: 'Binary search trees II: deleting, and why balance matters',
    short: 'The three deletion cases, why the in-order successor is the right replacement, and O(h) from log n to n.',
    source: 'BSTs & Heaps · Deleting an Element; Balancing',
    minutes: 22,
    prereq: ['bst-1'],
    plain: 'Removing a key is easy if it has no children (just cut it off) or one child (let the child take its place). With two children, you replace it with the **next key in sorted order** — the smallest key on its right — because that key is guaranteed to fit between everything on the left and everything on the right.',
    body: String.raw`
## Three cases

First search for the key. What happens next depends on how many children its node has.

### Case 1 — a leaf

Cut the link from its parent. Nothing else moves.

### Case 2 — one child

Link the parent **straight to the child**. The child's whole subtree moves up one level. The order is kept, because the subtree was already on the correct side of every ancestor.

### Case 3 — two children

You cannot simply remove the node: two subtrees would be left hanging from one link. Instead:

1. Find the **in-order successor**: the smallest key in the right subtree. Go **right once**, then **left** as far as possible.
2. **Copy** the successor's key into the node being deleted.
3. **Delete the successor** from the right subtree. It has no left child (otherwise that child would be smaller), so this is always case 1 or case 2.

:::derive Why the successor fits
Call the deleted key $x$ and its successor $s$. Every key in the left subtree is less than $x$, so also less than $s$. Every other key in the right subtree is greater than $s$, because $s$ was the smallest there. So $s$ sits correctly between the two subtrees — the BST property survives.

The **in-order predecessor** (largest key in the *left* subtree: left once, then right as far as possible) works by the mirror-image argument. The notes use the successor; either is accepted if you say which.
:::

\`\`\`python
def delete(node, key):
    if node is None:
        return None                          # key not found
    if key < node.data:
        node.left = delete(node.left, key)
    elif key > node.data:
        node.right = delete(node.right, key)
    else:                                    # this is the node
        if node.left is None:                # cases 1 and 2
            return node.right
        if node.right is None:               # case 2
            return node.left
        s = node.right                       # case 3: two children
        while s.left:
            s = s.left                       # in-order successor
        node.data = s.data                   # copy it up
        node.right = delete(node.right, s.data)   # remove the old copy
    return node
\`\`\`

Try the notes' deletions — 5, then 10, then 11 — on the tree after 18, 7 and 15 were inserted:

@widget bst | notes2:delete:11

## The notes' example, all the way through

Start from the tree built from **11, 9, 17, 5, 10, 13, 19, 12**, insert **18, 7, 15**, then delete **5, 10, 11**:

| step | what happens | case |
|---|---|---|
| insert 18 | 18 > 11, > 17, < 19 → left of 19 | |
| insert 7 | 7 < 11, < 9, > 5 → right of 5 | |
| insert 15 | 15 > 11, < 17, > 13 → right of 13 | |
| delete 5 | 5 has one child, 7: link 9 straight to 7 | 2 |
| delete 10 | 10 is a leaf: cut it off | 1 |
| delete 11 | two children; successor = right to 17, left to 13, left to **12**; copy 12 into the root and remove the old 12 (a leaf) | 3 |

The final tree has root 12; left subtree 9 (with left child 7); right subtree 17, whose children are 13 (with right child 15) and 19 (with left child 18). In-order: 7, 9, 12, 13, 15, 17, 18, 19.

## Balance and time complexity

Search, insert and delete all walk one root-to-leaf path, so each costs $O(h)$, where $h$ is the height.

| Shape | Height | Cost of search / insert / delete |
|---|---|---|
| balanced (as bushy as possible) | about $\log_2 n$ | $O(\log n)$ |
| skew (a chain) | $n - 1$ | $O(n)$ |

A million keys in a balanced BST: about 20 levels. In a chain: a million. To keep operations fast, the height must stay small. **Self-balancing** BSTs — AVL trees, red-black trees — do this automatically by rotating nodes after inserts and deletes; the notes leave them as further reading.

:::key What a BST buys you over a sorted array
Both search in $O(\log n)$ when well shaped. But inserting into a sorted array shifts up to $n$ elements, while a BST insertion just adds a leaf: $O(\log n)$ for a balanced tree. And an in-order traversal still gives the sorted list whenever you want it.
:::
`,
    visual: { widget: 'bst', arg: 'notes2:delete:11', title: 'Deleting with two children', blurb: 'The notes’ tree, ready to delete 11: watch the successor search go right once and then left, the key copied up, and the old copy removed. Then delete 5 (one child) and 10 (leaf) yourself.' },
    worked: String.raw`
:::example Exam-style question
Use the hospital BST built from **5041, 3127, 7290, 2045, 4388, 6150, 8473, 3999, 6702**.

**(a)** Patient 2045 is discharged. Delete it and name the case.
**(b)** Starting again from the original tree, delete 3127. Show how you found the replacement.
**(c)** Starting again from the original tree, delete the root 5041 using the in-order successor. Draw the result.
**(d)** Repeat (c) using the in-order predecessor instead. Are both results valid BSTs?
**(e)** Explain why the successor in (c) can never have a left child.
:::

:::solution (a) Delete 2045
2045 is a **leaf** (case 1): cut it from 3127. 3127 is left with only its right child 4388.
:::

:::solution (b) Delete 3127
3127 has **two children** (case 3). Successor: go right once to 4388, then left as far as possible → **3999** (no left child). Copy 3999 into 3127's node, then remove the old 3999, a leaf.
Result: 5041's left child is now 3999, with children 2045 and 4388; 4388 has no children.
:::

:::solution (c) Delete 5041 with the successor
Successor: right to 7290, then left to **6150**, which has no left child. Copy 6150 into the root. The old 6150 had one child (6702), so remove it with case 2: 7290's left child becomes 6702.

\`\`\`text
              6150
           /        \
       3127          7290
       /   \         /    \
    2045   4388   6702    8473
           /
        3999
\`\`\`
In-order: 2045, 3127, 3999, 4388, 6150, 6702, 7290, 8473 ✓ sorted.
:::

:::solution (d) With the predecessor
Predecessor: left to 3127, then right as far as possible → **4388**. Copy 4388 into the root; the old 4388 had one child (3999), so 3127's right child becomes 3999.
Root 4388; left 3127 (children 2045 and 3999); right 7290 (children 6150 → 6702, and 8473). In-order: 2045, 3127, 3999, 4388, 6150, 6702, 7290, 8473 — also sorted. **Both are valid BSTs**; they just have different shapes.
:::

:::solution (e) Why no left child
If the successor $s$ had a left child $t$, then $t < s$ and $t$ is still in the right subtree of the deleted node — so $t$ would be a smaller key there, contradicting "$s$ is the smallest". So deleting $s$ is always the easy case 1 or 2.
:::
`,
    quiz: [
      { q: 'Deleting a node with exactly one child…', o: ['is impossible', 'links its parent directly to that child', 'needs the in-order successor', 'deletes the whole subtree'], a: 1, w: 'The child’s subtree moves up one level and stays ordered.' },
      { q: 'In the notes’ tree (11 9 17 5 10 13 19 12), what is the in-order successor of 11?', o: ['13', '12', '10', '17'], a: 1, w: 'Right to 17, left to 13, left to 12, which has no left child.' },
      { q: 'The in-order predecessor of a node is…', o: ['the largest key in its left subtree', 'the smallest key in its right subtree', 'its parent', 'the root'], a: 0, w: 'Left once, then right as far as possible.' },
      { q: 'A BST holds n keys and is a chain. Deleting a key costs…', o: ['$O(1)$', '$O(\\log n)$', '$O(n)$', '$O(n^2)$'], a: 2, w: 'All operations are O(h), and a chain has h = n − 1.' },
      { q: 'Why does the two-children case use the successor and not just any key from the right subtree?', o: ['It is closer to the root', 'Only the smallest key on the right is guaranteed larger than all the left subtree and smaller than all the rest of the right', 'It has no right child', 'It is always a leaf'], a: 1, w: 'That is exactly what keeps the BST property.' },
    ],
    exam: String.raw`
- Name the case (leaf / one child / two children) before you delete — it is usually worth a mark.
- For two children, **show the successor search**: "right to 7290, left to 6150, no left child → successor 6150".
- If the question does not say successor or predecessor, use the successor (as in the notes) and say so.
- Finish with an in-order traversal to prove the result is still a BST.
`,
    practice: 'bst',
  },
];
