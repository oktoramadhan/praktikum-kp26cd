#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Simulasi Round-Robin Scheduling dengan Singly Circular Linked List.
// Setiap proses mendapat jatah waktu (quantum) secara bergiliran.
// Proses yang sudah selesai dikeluarkan dari lingkaran.

struct Process {
    char name[10];
    int remaining;           // sisa waktu eksekusi
    struct Process *next;
};

struct Process *createProcess(const char *name, int burst) {
    struct Process *p = malloc(sizeof(struct Process));
    if (p == NULL) {
        return NULL;
    }
    strcpy(p->name, name);
    p->remaining = burst;
    p->next = p;
    return p;
}

// Menambah proses di akhir antrean. Kita simpan pointer ke node
// TERAKHIR (tail), karena tail->next selalu adalah node pertama.
struct Process *enqueue(struct Process *tail, struct Process *p) {
    if (p == NULL) {
        return tail;
    }
    if (tail == NULL) {
        return p;
    }
    p->next = tail->next;
    tail->next = p;
    return p;                // proses baru menjadi tail
}

int main(void) {
    int quantum = 3;
    int time = 0;
    struct Process *tail = NULL;

    tail = enqueue(tail, createProcess("P1", 5));
    tail = enqueue(tail, createProcess("P2", 3));
    tail = enqueue(tail, createProcess("P3", 7));

    struct Process *prev = tail;          // node sebelum proses aktif
    struct Process *curr = tail->next;    // proses yang mendapat giliran

    while (curr != NULL) {
        int run = curr->remaining < quantum ? curr->remaining : quantum;
        curr->remaining -= run;
        time += run;
        printf("t=%2d  %s jalan %d unit, sisa %d\n",
               time, curr->name, run, curr->remaining);

        if (curr->remaining == 0) {
            printf("       %s selesai\n", curr->name);
            if (curr->next == curr) {     // proses terakhir di lingkaran
                free(curr);
                curr = NULL;
            } else {
                prev->next = curr->next;  // keluarkan dari lingkaran
                free(curr);
                curr = prev->next;
            }
        } else {
            prev = curr;                  // giliran pindah ke proses
            curr = curr->next;            // berikutnya (melingkar)
        }
    }

    printf("Semua proses selesai pada t=%d\n", time);
    return 0;
}
