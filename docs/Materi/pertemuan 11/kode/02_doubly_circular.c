#include <stdio.h>
#include <stdlib.h>

struct Node {
    int data;
    struct Node *prev;
    struct Node *next;
};

struct Node *createNode(int data) {
    struct Node *newNode = malloc(sizeof(struct Node));
    if (newNode == NULL) {
        return NULL;
    }

    newNode->data = data;
    newNode->prev = newNode;   // node tunggal: prev dan next
    newNode->next = newNode;   // menunjuk dirinya sendiri
    return newNode;
}

void printForward(struct Node *head) {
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

struct Node *insertAtBeginning(struct Node *head, int data) {
    struct Node *newNode = createNode(data);
    if (newNode == NULL) return head;
    if (head == NULL) {
        return newNode;
    }

    struct Node *last = head->prev;

    newNode->next = head;
    newNode->prev = last;
    last->next = newNode;
    head->prev = newNode;
    return newNode;                  // node baru menjadi head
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
    newNode->prev = temp;
    temp->next->prev = newNode;
    temp->next = newNode;
    return head;
}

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

void freeList(struct Node *head) {
    if (head == NULL) return;

    head->prev->next = NULL;       // putus lingkaran dulu
    while (head != NULL) {
        struct Node *nextNode = head->next;
        free(head);
        head = nextNode;
    }
}

int main(void) {
    struct Node *head = NULL;

    head = insertAtEnd(head, 10);
    head = insertAtEnd(head, 20);
    head = insertAtEnd(head, 30);
    head = insertAtBeginning(head, 5);
    head = insertAtEnd(head, 40);
    head = insertAtPosition(head, 4, 25);

    printf("Maju   : ");
    printForward(head);
    printf("Mundur : ");
    printBackward(head);

    head = deleteNode(head, 5);
    printf("Hapus 5 (head) -> maju   : ");
    printForward(head);

    head = deleteNode(head, 30);
    printf("Hapus 30       -> maju   : ");
    printForward(head);
    printf("                  mundur : ");
    printBackward(head);

    printf("head->prev = %d (node terakhir)\n", head->prev->data);
    printf("head->prev->next = %d (kembali ke head)\n", head->prev->next->data);

    freeList(head);
    return 0;
}
