/**
 * Data langkah-langkah animasi Circular Linked List.
 *
 * Setiap skenario berisi potongan kode C (harus identik dengan fungsi pada
 * docs/Materi/pertemuan 11/kode/*.c) dan daftar langkah. Setiap langkah
 * mendeskripsikan kondisi list SETELAH baris kode yang disorot dijalankan.
 */

export type PtrMap = Record<string, string | null | undefined>;

export interface Step {
  /** Urutan node yang diletakkan melingkar (layout). */
  ring: string[];
  /** Node yang belum/tidak berada di lingkaran (digambar di tengah). */
  floating: string[];
  /** Pointer next setiap node: id -> id. */
  next: Record<string, string>;
  /** Pointer prev setiap node (hanya doubly). */
  prev: Record<string, string>;
  /** Variabel pointer: nama -> id node, null = NULL, undefined = disembunyikan. */
  ptr: PtrMap;
  /** Variabel non-pointer yang ditampilkan, mis. {i: '1', pos: '3'}. */
  vars: Record<string, string>;
  /** Node yang sudah dikunjungi/dicetak. */
  visited: string[];
  /** Node yang sedang dihapus (digambar pudar). */
  removed: string[];
  /** Baris kode aktif (mulai dari 1). */
  line: number[];
  desc: string;
  output?: string;
}

export interface Scenario {
  title: string;
  kind: 'singly' | 'doubly';
  values: Record<string, number>;
  code: string;
  steps: Step[];
}

type Patch = Partial<Omit<Step, 'line' | 'desc'>> & {line: number[]; desc: string};

const circNext = (ids: string[]) =>
  Object.fromEntries(ids.map((id, i) => [id, ids[(i + 1) % ids.length]]));
const circPrev = (ids: string[]) =>
  Object.fromEntries(ids.map((id, i) => [id, ids[(i - 1 + ids.length) % ids.length]]));

const code = (s: string) => s.replace(/^\n/, '').replace(/\n\s*$/, '');

/** Menggabungkan patch secara bertahap: setiap langkah mewarisi langkah sebelumnya. */
function build(initial: Omit<Step, 'line' | 'desc'>, patches: Patch[]): Step[] {
  let cur = {...initial, line: [], desc: ''} as Step;
  return patches.map((p) => {
    cur = {
      ...cur,
      ...p,
      next: p.next ? {...cur.next, ...p.next} : cur.next,
      prev: p.prev ? {...cur.prev, ...p.prev} : cur.prev,
      ptr: p.ptr ? {...cur.ptr, ...p.ptr} : cur.ptr,
      vars: p.vars ? {...cur.vars, ...p.vars} : cur.vars,
    };
    return cur;
  });
}

function initial(ids: string[], doubly: boolean, ptr: PtrMap = {}): Omit<Step, 'line' | 'desc'> {
  return {
    ring: ids,
    floating: [],
    next: circNext(ids),
    prev: doubly ? circPrev(ids) : {},
    ptr,
    vars: {},
    visited: [],
    removed: [],
  };
}

/* ------------------------------------------------------------------ */
/* Singly: traversal                                                   */
/* ------------------------------------------------------------------ */

const singlyTraversal: Scenario = (() => {
  const ids = ['a', 'b', 'c', 'd'];
  const values = {a: 10, b: 20, c: 30, d: 40};
  const patches: Patch[] = [
    {
      line: [1],
      desc: 'List circular berisi 4 node. Perhatikan panah dari 40: bukan ke NULL, melainkan kembali ke 10 (head).',
    },
    {line: [2], desc: 'head tidak NULL, jadi list tidak kosong. Lanjut ke traversal.'},
    {line: [7], ptr: {temp: 'a'}, desc: 'temp mulai dari node yang ditunjuk head.'},
  ];
  ids.forEach((id, i) => {
    const nxt = ids[(i + 1) % ids.length];
    const back = nxt === 'a';
    patches.push({
      line: [9],
      visited: ids.slice(0, i + 1),
      output: ids.slice(0, i + 1).map((x) => values[x as keyof typeof values]).join(' '),
      desc: `Cetak temp->data → ${values[id as keyof typeof values]}.`,
    });
    patches.push({
      line: [10],
      ptr: {temp: nxt},
      desc: back
        ? `temp = temp->next. Node 40 menunjuk kembali ke head, jadi temp kembali ke 10.`
        : `temp = temp->next → temp pindah ke ${values[nxt as keyof typeof values]}.`,
    });
    patches.push({
      line: [11],
      desc: back
        ? 'temp == head → kondisi while bernilai false, loop berhenti. Setiap node tercetak tepat satu kali.'
        : `temp (${values[nxt as keyof typeof values]}) != head → ulangi loop.`,
    });
  });
  patches.push({line: [12], desc: 'Traversal selesai tanpa pernah bertemu NULL.'});

  return {
    title: 'Traversal Singly Circular Linked List',
    kind: 'singly',
    values,
    code: code(String.raw`
void printList(struct Node *head) {
    if (head == NULL) {
        printf("List kosong\n");
        return;
    }

    struct Node *temp = head;
    do {
        printf("%d ", temp->data);
        temp = temp->next;
    } while (temp != head);
    printf("\n");
}
`),
    steps: build(initial(ids, false, {head: 'a'}), patches),
  };
})();

/* ------------------------------------------------------------------ */
/* Singly: insert di awal & di akhir                                   */
/* ------------------------------------------------------------------ */

function singlyInsert(atBeginning: boolean): Scenario {
  const ids = ['a', 'b', 'c'];
  const newVal = atBeginning ? 5 : 40;
  const values = {a: 10, b: 20, c: 30, n: newVal};
  const finalRing = atBeginning ? ['n', 'a', 'b', 'c'] : ['a', 'b', 'c', 'n'];
  const fn = atBeginning ? 'insertAtBeginning' : 'insertAtEnd';

  const patches: Patch[] = [
    {
      line: [1],
      desc: `List awal: 10 → 20 → 30 → (kembali ke 10). Kita akan menambahkan ${newVal} di ${
        atBeginning ? 'awal' : 'akhir'
      } list.`,
    },
    {
      line: [2],
      floating: ['n'],
      next: {n: 'n'},
      ptr: {newNode: 'n'},
      desc: `createNode(${newVal}) membuat node baru. Karena dibuat sendirian, next-nya menunjuk ke dirinya sendiri.`,
    },
    {line: [3, 4], desc: 'Alokasi berhasil dan head tidak NULL, jadi list sudah berisi node.'},
    {line: [8], ptr: {last: 'a'}, desc: 'Untuk menyambung lingkaran, kita perlu node terakhir. last mulai dari head.'},
    {line: [9], desc: 'last->next (20) != head → belum node terakhir.'},
    {line: [10], ptr: {last: 'b'}, desc: 'last maju ke 20.'},
    {line: [9], desc: 'last->next (30) != head → lanjut.'},
    {line: [10], ptr: {last: 'c'}, desc: 'last maju ke 30.'},
    {line: [9], desc: 'last->next == head → loop berhenti. last sekarang node terakhir (30).'},
    {line: [13], next: {n: 'a'}, desc: `newNode->next = head: node ${newVal} menunjuk ke 10.`},
    {
      line: [14],
      next: {c: 'n'},
      desc: `last->next = newNode: 30 sekarang menunjuk ke ${newVal}, bukan lagi ke 10. Lingkaran tersambung lewat node baru.`,
    },
    atBeginning
      ? {
          line: [15],
          ring: finalRing,
          floating: [],
          ptr: {head: 'n', newNode: undefined, last: undefined},
          desc: 'return newNode: node 5 menjadi head baru. Hasil: 5 → 10 → 20 → 30 → (kembali ke 5).',
        }
      : {
          line: [15],
          ring: finalRing,
          floating: [],
          ptr: {newNode: undefined, last: undefined},
          desc: 'return head: head tetap 10, node 40 berada di posisi terakhir. Hasil: 10 → 20 → 30 → 40 → (kembali ke 10).',
        },
  ];

  return {
    title: atBeginning ? 'Insert di Awal (Singly Circular)' : 'Insert di Akhir (Singly Circular)',
    kind: 'singly',
    values,
    code: code(String.raw`
struct Node *${fn}(struct Node *head, int data) {
    struct Node *newNode = createNode(data);
    if (newNode == NULL) return head;
    if (head == NULL) {
        return newNode;
    }

    struct Node *last = head;
    while (last->next != head) {
        last = last->next;
    }

    newNode->next = head;
    last->next = newNode;
    return ${atBeginning ? 'newNode' : 'head'};
}
`),
    steps: build(initial(ids, false, {head: 'a'}), patches),
  };
}

/* ------------------------------------------------------------------ */
/* Singly: hapus node                                                  */
/* ------------------------------------------------------------------ */

const singlyDelete: Scenario = {
  title: 'Hapus Node (Singly Circular)',
  kind: 'singly',
  values: {a: 10, b: 20, c: 30, d: 40},
  code: code(String.raw`
struct Node *deleteNode(struct Node *head, int key) {
    if (head == NULL) return NULL;

    struct Node *curr = head;
    struct Node *prev = NULL;
    while (curr->data != key) {
        prev = curr;
        curr = curr->next;
        if (curr == head) {
            printf("Data %d tidak ditemukan\n", key);
            return head;
        }
    }

    if (curr->next == curr) {      // hanya satu node
        free(curr);
        return NULL;
    }

    if (curr == head) {            // menghapus head
        struct Node *last = head;
        while (last->next != head) {
            last = last->next;
        }
        head = head->next;
        last->next = head;
    } else {                       // menghapus node lain
        prev->next = curr->next;
    }

    free(curr);
    return head;
}
`),
  steps: build(initial(['a', 'b', 'c', 'd'], false, {head: 'a'}), [
    {line: [1], desc: 'Kita akan menghapus node bernilai 30 (key = 30).'},
    {line: [2], desc: 'List tidak kosong.'},
    {line: [4, 5], ptr: {curr: 'a', prev: null}, desc: 'curr mulai dari head, prev masih NULL.'},
    {line: [6], desc: 'curr->data (10) != 30 → masuk loop pencarian.'},
    {line: [7], ptr: {prev: 'a'}, desc: 'prev = curr: simpan node sebelum curr.'},
    {line: [8], ptr: {curr: 'b'}, desc: 'curr maju ke 20.'},
    {line: [9], desc: 'curr != head → belum memutari seluruh list.'},
    {line: [6], desc: 'curr->data (20) != 30 → lanjut mencari.'},
    {line: [7], ptr: {prev: 'b'}, desc: 'prev = curr (20).'},
    {line: [8], ptr: {curr: 'c'}, desc: 'curr maju ke 30.'},
    {line: [9], desc: 'curr != head.'},
    {line: [6], desc: 'curr->data == 30 → ketemu! Loop berhenti.'},
    {line: [15], desc: 'curr->next != curr → list berisi lebih dari satu node.'},
    {line: [20], desc: 'curr bukan head → kita masuk ke blok else.'},
    {
      line: [28],
      next: {b: 'd'},
      removed: ['c'],
      desc: 'prev->next = curr->next: 20 kini langsung menunjuk ke 40, melompati 30.',
    },
    {
      line: [31],
      ring: ['a', 'b', 'd'],
      removed: [],
      ptr: {curr: undefined},
      desc: 'free(curr): memori node 30 dibebaskan. Lingkaran tetap utuh: 10 → 20 → 40 → (kembali ke 10).',
    },
    {line: [32], ptr: {prev: undefined}, desc: 'return head: head tidak berubah (tetap 10).'},
  ]),
};

/* ------------------------------------------------------------------ */
/* Doubly: insert di akhir (O(1))                                      */
/* ------------------------------------------------------------------ */

const doublyInsertEnd: Scenario = {
  title: 'Insert di Akhir (Doubly Circular)',
  kind: 'doubly',
  values: {a: 10, b: 20, c: 30, n: 40},
  code: code(String.raw`
struct Node *insertAtEnd(struct Node *head, int data) {
    struct Node *newNode = createNode(data);
    if (newNode == NULL) return head;
    if (head == NULL) {
        return newNode;
    }

    struct Node *last = head->prev;   // tanpa traversal!

    newNode->next = head;
    newNode->prev = last;
    last->next = newNode;
    head->prev = newNode;
    return head;
}
`),
  steps: build(initial(['a', 'b', 'c'], true, {head: 'a'}), [
    {
      line: [1],
      desc: 'Doubly circular: panah next (biru) memutar searah jarum jam, panah prev (oranye) berlawanan arah. head->prev menunjuk ke 30.',
    },
    {
      line: [2],
      floating: ['n'],
      next: {n: 'n'},
      prev: {n: 'n'},
      ptr: {newNode: 'n'},
      desc: 'createNode(40): node baru dengan prev dan next yang menunjuk dirinya sendiri.',
    },
    {line: [3, 4], desc: 'Alokasi berhasil dan list tidak kosong.'},
    {
      line: [8],
      ptr: {last: 'c'},
      desc: 'last = head->prev: node terakhir didapat LANGSUNG tanpa loop. Inilah keunggulan doubly circular, operasinya O(1).',
    },
    {line: [10], next: {n: 'a'}, desc: 'newNode->next = head: 40 menunjuk maju ke 10.'},
    {line: [11], prev: {n: 'c'}, desc: 'newNode->prev = last: 40 menunjuk mundur ke 30.'},
    {line: [12], next: {c: 'n'}, desc: 'last->next = newNode: 30 sekarang maju ke 40.'},
    {line: [13], prev: {a: 'n'}, desc: 'head->prev = newNode: 10 sekarang mundur ke 40. Keempat sambungan sudah benar.'},
    {
      line: [14],
      ring: ['a', 'b', 'c', 'n'],
      floating: [],
      ptr: {newNode: undefined, last: undefined},
      desc: 'Selesai. Maju: 10 → 20 → 30 → 40 → 10. Mundur: 10 → 40 → 30 → 20 → 10.',
    },
  ]),
};

/* ------------------------------------------------------------------ */
/* Doubly: traversal mundur                                            */
/* ------------------------------------------------------------------ */

const doublyBackward: Scenario = (() => {
  const ids = ['a', 'b', 'c', 'd'];
  const values = {a: 10, b: 20, c: 30, d: 40};
  const order = ['d', 'c', 'b', 'a'];
  const patches: Patch[] = [
    {line: [1], desc: 'Kita akan mencetak list dari belakang ke depan.'},
    {line: [2], desc: 'List tidak kosong.'},
    {line: [7], ptr: {last: 'd'}, desc: 'last = head->prev: node terakhir (40) langsung didapat dari head.'},
    {line: [8], ptr: {temp: 'd'}, desc: 'temp mulai dari node terakhir.'},
  ];
  order.forEach((id, i) => {
    const nxt = order[(i + 1) % order.length];
    const back = nxt === 'd';
    const v = (x: string) => values[x as keyof typeof values];
    patches.push({
      line: [10],
      visited: order.slice(0, i + 1),
      output: order.slice(0, i + 1).map(v).join(' '),
      desc: `Cetak temp->data → ${v(id)}.`,
    });
    patches.push({
      line: [11],
      ptr: {temp: nxt},
      desc: back
        ? 'temp = temp->prev. prev milik head adalah node terakhir, jadi temp kembali ke 40.'
        : `temp = temp->prev → temp mundur ke ${v(nxt)}.`,
    });
    patches.push({
      line: [12],
      desc: back ? 'temp == last → loop berhenti.' : `temp (${v(nxt)}) != last → ulangi loop.`,
    });
  });
  patches.push({line: [13], desc: 'Traversal mundur selesai: 40 30 20 10.'});

  return {
    title: 'Traversal Mundur (Doubly Circular)',
    kind: 'doubly',
    values,
    code: code(String.raw`
void printBackward(struct Node *head) {
    if (head == NULL) {
        printf("List kosong\n");
        return;
    }

    struct Node *last = head->prev;
    struct Node *temp = last;
    do {
        printf("%d ", temp->data);
        temp = temp->prev;
    } while (temp != last);
    printf("\n");
}
`),
    steps: build(initial(ids, true, {head: 'a'}), patches),
  };
})();

/* ------------------------------------------------------------------ */
/* Doubly: hapus head                                                  */
/* ------------------------------------------------------------------ */

const doublyDelete: Scenario = {
  title: 'Hapus Head (Doubly Circular)',
  kind: 'doubly',
  values: {a: 10, b: 20, c: 30, d: 40},
  code: code(String.raw`
struct Node *deleteNode(struct Node *head, int key) {
    if (head == NULL) return NULL;

    struct Node *curr = head;
    while (curr->data != key) {
        curr = curr->next;
        if (curr == head) {
            printf("Data %d tidak ditemukan\n", key);
            return head;
        }
    }

    if (curr->next == curr) {      // hanya satu node
        free(curr);
        return NULL;
    }

    curr->prev->next = curr->next;
    curr->next->prev = curr->prev;
    if (curr == head) {
        head = curr->next;
    }

    free(curr);
    return head;
}
`),
  steps: build(initial(['a', 'b', 'c', 'd'], true, {head: 'a'}), [
    {line: [1], desc: 'Kita akan menghapus node 10, yaitu head (key = 10).'},
    {line: [2], desc: 'List tidak kosong.'},
    {line: [4], ptr: {curr: 'a'}, desc: 'curr mulai dari head.'},
    {line: [5], desc: 'curr->data == 10 → langsung ketemu, loop tidak dijalankan.'},
    {line: [13], desc: 'curr->next != curr → list berisi lebih dari satu node.'},
    {
      line: [18],
      next: {d: 'b'},
      removed: ['a'],
      desc: 'curr->prev->next = curr->next: node sebelum curr (40) kini maju langsung ke 20.',
    },
    {
      line: [19],
      prev: {b: 'd'},
      desc: 'curr->next->prev = curr->prev: node 20 kini mundur langsung ke 40. Node 10 sudah terlepas dari lingkaran.',
    },
    {
      line: [20, 21],
      ptr: {head: 'b'},
      desc: 'curr adalah head, jadi head dipindah ke node berikutnya (20). Tidak perlu mencari node terakhir seperti pada singly.',
    },
    {
      line: [24],
      ring: ['b', 'c', 'd'],
      removed: [],
      ptr: {curr: undefined},
      desc: 'free(curr): node 10 dibebaskan. List: 20 ⇄ 30 ⇄ 40 ⇄ (kembali ke 20).',
    },
    {line: [25], desc: 'return head: head baru adalah 20.'},
  ]),
};

/* ------------------------------------------------------------------ */
/* Singly: insert di posisi tertentu                                   */
/* ------------------------------------------------------------------ */

const singlyInsertPos: Scenario = {
  title: 'Insert di Posisi Tertentu (Singly Circular)',
  kind: 'singly',
  values: {a: 10, b: 20, c: 30, d: 40, n: 25},
  code: code(String.raw`
struct Node *insertAtPosition(struct Node *head, int pos, int data) {
    if (pos < 1) {
        printf("Posisi tidak valid\n");
        return head;
    }
    if (pos == 1) {
        return insertAtBeginning(head, data);
    }
    if (head == NULL) {
        printf("Posisi tidak valid\n");
        return head;
    }

    struct Node *temp = head;
    for (int i = 1; i < pos - 1; i++) {
        temp = temp->next;
        if (temp == head) {
            printf("Posisi tidak valid\n");
            return head;
        }
    }

    struct Node *newNode = createNode(data);
    if (newNode == NULL) return head;

    newNode->next = temp->next;
    temp->next = newNode;
    return head;
}
`),
  steps: build(initial(['a', 'b', 'c', 'd'], false, {head: 'a'}), [
    {
      line: [1],
      vars: {pos: '3', data: '25'},
      desc: 'Sisipkan 25 di posisi 3. Artinya 25 harus diletakkan SETELAH node ke-2 (20).',
    },
    {line: [2], desc: 'pos tidak kurang dari 1 → posisi valid.'},
    {line: [6], desc: 'pos bukan 1 → bukan insert di awal.'},
    {line: [9], desc: 'List tidak kosong.'},
    {line: [14], ptr: {temp: 'a'}, desc: 'temp mulai dari head, yaitu node di posisi 1.'},
    {line: [15], vars: {i: '1'}, desc: 'i = 1 < pos - 1 (2) → masuk loop.'},
    {line: [16], ptr: {temp: 'b'}, desc: 'temp maju ke node di posisi 2.'},
    {line: [17], desc: 'temp != head → kita belum memutari list, posisinya masih ada.'},
    {
      line: [15],
      vars: {i: '2'},
      desc: 'i = 2, tidak lagi < 2 → loop berhenti. temp kini berada tepat SEBELUM posisi tujuan.',
    },
    {
      line: [23],
      floating: ['n'],
      next: {n: 'n'},
      ptr: {newNode: 'n'},
      desc: 'Node baru dibuat SETELAH posisi terbukti valid, supaya tidak ada memori yang bocor jika posisi salah.',
    },
    {line: [24], desc: 'Alokasi berhasil.'},
    {line: [26], next: {n: 'c'}, desc: 'newNode->next = temp->next: 25 menunjuk ke 30 (node setelah temp).'},
    {line: [27], next: {b: 'n'}, desc: 'temp->next = newNode: 20 sekarang menunjuk ke 25.'},
    {
      line: [28],
      ring: ['a', 'b', 'n', 'c', 'd'],
      floating: [],
      ptr: {temp: undefined, newNode: undefined},
      desc: 'Selesai: 10 → 20 → 25 → 30 → 40 → (kembali ke 10). head tidak berubah.',
    },
  ]),
};

/* ------------------------------------------------------------------ */
/* Kasus khusus                                                        */
/* ------------------------------------------------------------------ */

const singlyInsertEmpty: Scenario = {
  title: 'Kasus Khusus: Insert ke List Kosong',
  kind: 'singly',
  values: {n: 10},
  code: singlyInsert(false).code,
  steps: build(initial([], false, {head: null}), [
    {line: [1], desc: 'List masih kosong: head == NULL. Kita akan menambahkan 10.'},
    {
      line: [2],
      floating: ['n'],
      next: {n: 'n'},
      ptr: {newNode: 'n'},
      desc: 'createNode(10): next node baru menunjuk ke dirinya sendiri.',
    },
    {line: [3], desc: 'Alokasi berhasil.'},
    {line: [4], desc: 'head == NULL → tidak ada node terakhir yang perlu dicari.'},
    {
      line: [5],
      ring: ['n'],
      floating: [],
      ptr: {head: 'n', newNode: undefined},
      desc: 'return newNode: node 10 menjadi head. Karena next-nya menunjuk ke dirinya sendiri, ia sudah membentuk lingkaran berisi satu node.',
    },
  ]),
};

const singlyDeleteLast: Scenario = {
  title: 'Kasus Khusus: Menghapus Satu-satunya Node',
  kind: 'singly',
  values: {a: 10},
  code: singlyDelete.code,
  steps: build(initial(['a'], false, {head: 'a'}), [
    {line: [1], desc: 'List hanya berisi satu node (10), dan next-nya menunjuk ke dirinya sendiri. Kita menghapus 10.'},
    {line: [2], desc: 'List tidak kosong.'},
    {line: [4, 5], ptr: {curr: 'a', prev: null}, desc: 'curr = head, prev = NULL.'},
    {line: [6], desc: 'curr->data == 10 → langsung ketemu.'},
    {
      line: [15],
      removed: ['a'],
      desc: 'curr->next == curr → ini satu-satunya node. Tidak ada tetangga yang perlu disambungkan.',
    },
    {
      line: [16],
      ring: [],
      removed: [],
      ptr: {curr: undefined, prev: undefined},
      desc: 'free(curr): node dibebaskan. Perhatikan head masih menyimpan alamat lama yang sudah tidak valid (dangling pointer)!',
    },
    {
      line: [17],
      ptr: {head: null},
      desc: 'return NULL: pemanggil menulis head = deleteNode(head, 10), sehingga head menjadi NULL. List kembali kosong.',
    },
  ]),
};

const singlyDeleteNotFound: Scenario = (() => {
  const ids = ['a', 'b', 'c'];
  const v: Record<string, number> = {a: 10, b: 20, c: 30};
  const patches: Patch[] = [
    {line: [1], desc: 'Kita mencoba menghapus 99, padahal 99 tidak ada di list.'},
    {line: [2], desc: 'List tidak kosong.'},
    {line: [4, 5], ptr: {curr: 'a', prev: null}, desc: 'curr = head, prev = NULL.'},
  ];
  ids.forEach((id, i) => {
    const nxt = ids[(i + 1) % ids.length];
    const back = nxt === 'a';
    patches.push({line: [6], desc: `curr->data (${v[id]}) != 99 → lanjut mencari.`});
    patches.push({line: [7], ptr: {prev: id}, desc: `prev = curr (${v[id]}).`});
    patches.push({
      line: [8],
      ptr: {curr: nxt},
      desc: back ? 'curr = curr->next → curr kembali ke head (10)!' : `curr maju ke ${v[nxt]}.`,
    });
    patches.push({
      line: [9],
      desc: back
        ? 'curr == head → kita sudah memutari list satu putaran penuh. Artinya 99 tidak ada.'
        : 'curr != head → belum satu putaran.',
    });
  });
  patches.push({line: [10], output: 'Data 99 tidak ditemukan', desc: 'Tampilkan pesan bahwa data tidak ditemukan.'});
  patches.push({
    line: [11],
    ptr: {curr: undefined, prev: undefined},
    desc: 'return head: list dikembalikan tanpa perubahan. Tanpa pengecekan curr == head, loop ini akan berputar selamanya.',
  });
  return {
    title: 'Kasus Khusus: Data Tidak Ditemukan',
    kind: 'singly',
    values: v,
    code: singlyDelete.code,
    steps: build(initial(ids, false, {head: 'a'}), patches),
  };
})();

export const SCENARIOS = {
  'singly-traversal': singlyTraversal,
  'singly-insert-awal': singlyInsert(true),
  'singly-insert-akhir': singlyInsert(false),
  'singly-insert-posisi': singlyInsertPos,
  'singly-delete': singlyDelete,
  'singly-insert-kosong': singlyInsertEmpty,
  'singly-delete-satu-node': singlyDeleteLast,
  'singly-delete-tidak-ditemukan': singlyDeleteNotFound,
  'doubly-insert-akhir': doublyInsertEnd,
  'doubly-traversal-mundur': doublyBackward,
  'doubly-delete': doublyDelete,
} satisfies Record<string, Scenario>;

export type ScenarioId = keyof typeof SCENARIOS;
