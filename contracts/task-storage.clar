;; Task Storage Contract - StacksChain Task Ledger Protocol
;; Audited patterns from Clarity book Counter example
;; Focus: Rock-solid fundamentals that pass all Clarity checks

;; ===== DATA STRUCTURES =====
;; Task map: stores individual tasks by ID
(define-map tasks 
  { task-id: uint } 
  { 
    owner: principal,
    title: (string-utf8 64),        ;; Conservative length limit
    status: uint,                   ;; 0=pending, 1=completed  
    created-height: uint
  }
)

;; User task count map: tracks how many tasks each user has created
(define-map user-task-count 
  { owner: principal } 
  { count: uint }
)

;; Next task ID counter
(define-data-var next-task-id uint u1)

;; ===== ERROR CONSTANTS =====
(define-constant ERR_NOT_FOUND (err u404))
(define-constant ERR_UNAUTHORIZED (err u403))
(define-constant ERR_INVALID_INPUT (err u400))
(define-constant ERR_ALREADY_COMPLETED (err u409))

;; ===== PRIVATE FUNCTIONS =====
;; Helper function to increment user's task count
(define-private (increment-user-count (user principal))
  (let ((current-count (default-to u0 (get count (map-get? user-task-count { owner: user })))))
    (map-set user-task-count 
      { owner: user } 
      { count: (+ current-count u1) }
    )
  )
)

;; ===== READ-ONLY FUNCTIONS =====
;; Get a specific task by ID
(define-read-only (get-task (task-id uint))
  (map-get? tasks { task-id: task-id })
)

;; Get task count for a specific user
(define-read-only (get-user-task-count (user principal))
  (default-to u0 (get count (map-get? user-task-count { owner: user })))
)

;; Get the next task ID that will be assigned
(define-read-only (get-next-task-id)
  (var-get next-task-id)
)

;; ===== PUBLIC FUNCTIONS =====
;; Create a new task
(define-public (create-task (title (string-utf8 64)))
  (let ((task-id (var-get next-task-id)))
    ;; Input validation
    (asserts! (> (len title) u0) ERR_INVALID_INPUT)
    (asserts! (<= (len title) u64) ERR_INVALID_INPUT)
    
    ;; Store the task
    (map-set tasks
      { task-id: task-id }
      {
        owner: tx-sender,
        title: title,
        status: u0,                 ;; pending
        created-height: stacks-block-height
      }
    )
    
    ;; Update counters
    (increment-user-count tx-sender)
    (var-set next-task-id (+ task-id u1))
    
    ;; Return the task ID
    (ok task-id)
  )
)

;; Complete a task (only by owner)
(define-public (complete-task (task-id uint))
  (let ((task-data (unwrap! (map-get? tasks { task-id: task-id }) ERR_NOT_FOUND)))
    ;; Authorization check - only task owner can complete
    (asserts! (is-eq (get owner task-data) tx-sender) ERR_UNAUTHORIZED)
    ;; State validation - prevent double completion
    (asserts! (is-eq (get status task-data) u0) ERR_ALREADY_COMPLETED)
    
    ;; Update task status to completed
    (map-set tasks
      { task-id: task-id }
      (merge task-data { status: u1 })
    )
    
    (ok true)
  )
)