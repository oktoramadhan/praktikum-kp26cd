#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *next;
};

struct Node *createNode(int data) {
    struct Node *newNode = malloc(sizeof(struct Node));
    if (newNode == NULL) {
        return NULL;
    }

    newNode->data = data;
    newNode->next = newNode;   // node tunggal menunjuk dirinya sendiri
    return newNode;
}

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

struct Node *insertAtBeginning(struct Node *head, int data) {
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
    return newNode;
}

struct Node *insertAtEnd(struct Node *head, int data) {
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
    return head;
}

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

void freeList(struct Node *head) {
    if (head == NULL) return;

    struct Node *curr = head->next;
    while (curr != head) {
        struct Node *nextNode = curr->next;
        free(curr);
        curr = nextNode;
    }
    free(head);
}

int main(void) {
    struct Node *head = NULL;

    head = insertAtEnd(head, 10);
    head = insertAtEnd(head, 20);
    head = insertAtEnd(head, 30);
    printf("List awal          : ");
    printList(head);

    head = insertAtBeginning(head, 5);
    printf("Insert 5 di awal   : ");
    printList(head);

    head = insertAtEnd(head, 40);
    printf("Insert 40 di akhir : ");
    printList(head);

    head = insertAtPosition(head, 3, 25);
    printf("Insert 25 di pos 3 : ");
    printList(head);

    printf("Insert 99 di pos 9 : ");
    head = insertAtPosition(head, 9, 99);

    head = deleteNode(head, 30);
    printf("Hapus 30           : ");
    printList(head);

    head = deleteNode(head, 5);
    printf("Hapus 5 (head)     : ");
    printList(head);

    head = deleteNode(head, 99);

    // Bukti list benar-benar melingkar:
    // berjalan 7 langkah dari head tetap kembali ke node di dalam list
    printf("7 langkah dari head: ");
    struct Node *temp = head;
    for (int i = 0; i < 7; i++) {
        printf("%d ", temp->data);
        temp = temp->next;
    }
    printf("\n");

    freeList(head);
    return 0;
}
