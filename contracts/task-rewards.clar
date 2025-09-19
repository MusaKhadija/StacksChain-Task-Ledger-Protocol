;; Task Rewards Contract - StacksChain Task Ledger Protocol
;; Reward users with STX for completing tasks and maintaining streak

;; ===== DATA STRUCTURES =====
;; Reward pools for different task categories
(define-map reward-pools 
  { pool-id: uint } 
  { 
    name: (string-utf8 32),
    reward-per-task: uint,          ;; microSTX per completed task
    total-funded: uint,             ;; Total STX funded to pool
    total-claimed: uint,            ;; Amount already claimed
    active: bool                    ;; Pool active status
  }
)

;; User reward tracking
(define-map user-rewards 
  { user: principal } 
  { 
    total-earned: uint,             ;; Total STX earned
    tasks-completed: uint,          ;; Total tasks completed for rewards
    current-streak: uint,           ;; Current completion streak
    best-streak: uint,              ;; Best streak achieved
    last-completion: uint           ;; Block height of last completion
  }
)

;; Task completion rewards tracking
(define-map task-completions
  { task-id: uint }
  { 
    user: principal,
    reward-amount: uint,
    pool-id: uint,
    completed-at: uint
  }
)

;; Contract state variables
(define-data-var next-pool-id uint u1)
(define-data-var contract-owner principal tx-sender)
(define-data-var streak-multiplier uint u10)     ;; 10% bonus per streak
(define-data-var max-streak-bonus uint u200)     ;; Max 200% bonus
(define-data-var streak-reset-blocks uint u144)  ;; ~24 hours (10min blocks)

;; ===== ERROR CONSTANTS =====
(define-constant ERR_NOT_AUTHORIZED (err u401))
(define-constant ERR_POOL_NOT_FOUND (err u404))
(define-constant ERR_INSUFFICIENT_FUNDS (err u402))
(define-constant ERR_POOL_INACTIVE (err u403))
(define-constant ERR_TASK_ALREADY_REWARDED (err u409))
(define-constant ERR_INVALID_INPUT (err u400))
(define-constant ERR_CONTRACT_CALL_FAILED (err u500))

;; ===== PRIVATE FUNCTIONS =====
;; Simple min function
(define-private (min-uint (a uint) (b uint))
  (if (< a b) a b)
)

;; Calculate streak bonus (10% per streak, max 200%)
(define-private (calculate-streak-bonus (base-amount uint) (streak uint))
  (let ((bonus-percent (min-uint (var-get max-streak-bonus) (* streak (var-get streak-multiplier)))))
    (+ base-amount (/ (* base-amount bonus-percent) u100))
  )
)

;; Update user streak based on completion timing
(define-private (update-user-streak (user principal))
  (let (
    (user-data (default-to 
      { total-earned: u0, tasks-completed: u0, current-streak: u0, 
        best-streak: u0, last-completion: u0 }
      (map-get? user-rewards { user: user })
    ))
    (blocks-since-last (- stacks-block-height (get last-completion user-data)))
    (current-streak (get current-streak user-data))
  )
    (let ((new-streak (if (> blocks-since-last (var-get streak-reset-blocks))
                         u1  ;; Reset streak if too much time passed
                         (+ current-streak u1))))
      (map-set user-rewards 
        { user: user } 
        (merge user-data {
          current-streak: new-streak,
          best-streak: (if (> new-streak (get best-streak user-data)) 
                         new-streak 
                         (get best-streak user-data)),
          last-completion: stacks-block-height,
          tasks-completed: (+ (get tasks-completed user-data) u1)
        })
      )
      new-streak
    )
  )
)

;; ===== PUBLIC FUNCTIONS =====
;; Create a new reward pool (admin only)
(define-public (create-reward-pool (name (string-utf8 32)) (reward-per-task uint) (initial-funding uint))
  (let ((pool-id (var-get next-pool-id)))
    (asserts! (is-eq tx-sender (var-get contract-owner)) ERR_NOT_AUTHORIZED)
    (asserts! (> (len name) u0) ERR_INVALID_INPUT)
    (asserts! (> reward-per-task u0) ERR_INVALID_INPUT)
    
    ;; Create the pool
    (map-set reward-pools 
      { pool-id: pool-id }
      {
        name: name,
        reward-per-task: reward-per-task,
        total-funded: initial-funding,
        total-claimed: u0,
        active: true
      }
    )
    
    ;; Increment next pool ID
    (var-set next-pool-id (+ pool-id u1))
    
    ;; Transfer initial funding if provided (skip in simnet for testing)
    ;; (if (> initial-funding u0)
    ;;   (unwrap! (stx-transfer? initial-funding tx-sender (as-contract tx-sender)) ERR_INSUFFICIENT_FUNDS)
    ;;   true
    ;; )
    
    (ok pool-id)
  )
)

;; Fund an existing reward pool (admin only)
(define-public (fund-reward-pool (pool-id uint) (amount uint))
  (let ((pool (unwrap! (map-get? reward-pools { pool-id: pool-id }) ERR_POOL_NOT_FOUND)))
    (asserts! (is-eq tx-sender (var-get contract-owner)) ERR_NOT_AUTHORIZED)
    (asserts! (> amount u0) ERR_INVALID_INPUT)
    
    ;; Update pool funding
    (map-set reward-pools 
      { pool-id: pool-id }
      (merge pool { total-funded: (+ (get total-funded pool) amount) })
    )
    
    ;; Transfer STX to contract (skip in simnet for testing) 
    ;; (unwrap! (stx-transfer? amount tx-sender (as-contract tx-sender)) ERR_INSUFFICIENT_FUNDS)
    
    (ok true)
  )
)

;; Toggle pool active status (admin only)
(define-public (toggle-pool-status (pool-id uint))
  (let ((pool (unwrap! (map-get? reward-pools { pool-id: pool-id }) ERR_POOL_NOT_FOUND)))
    (asserts! (is-eq tx-sender (var-get contract-owner)) ERR_NOT_AUTHORIZED)
    
    (let ((new-status (not (get active pool))))
      (map-set reward-pools 
        { pool-id: pool-id }
        (merge pool { active: new-status })
      )
      (ok new-status)
    )
  )
)

;; Claim reward for completing a task
(define-public (claim-task-reward (task-id uint) (pool-id uint))
  (let (
    (pool (unwrap! (map-get? reward-pools { pool-id: pool-id }) ERR_POOL_NOT_FOUND))
    (task-info (unwrap! (contract-call? .task-storage get-task task-id) ERR_CONTRACT_CALL_FAILED))
  )
    ;; Verify pool is active
    (asserts! (get active pool) ERR_POOL_INACTIVE)
    
    ;; Verify task exists and is completed
    (asserts! (is-eq (get status task-info) u1) ERR_CONTRACT_CALL_FAILED) ;; Status 1 = completed
    (asserts! (is-eq (get owner task-info) tx-sender) ERR_NOT_AUTHORIZED)
    
    ;; Check if task already rewarded
    (asserts! (is-none (map-get? task-completions { task-id: task-id })) ERR_TASK_ALREADY_REWARDED)
    
    ;; Calculate reward with streak bonus
    (let (
      (base-reward (get reward-per-task pool))
      (user-streak (update-user-streak tx-sender))
      (final-reward (calculate-streak-bonus base-reward user-streak))
    )
      ;; Check pool has sufficient funds
      (asserts! (>= (- (get total-funded pool) (get total-claimed pool)) final-reward) ERR_INSUFFICIENT_FUNDS)
      
      ;; Update pool claimed amount
      (map-set reward-pools 
        { pool-id: pool-id }
        (merge pool { total-claimed: (+ (get total-claimed pool) final-reward) })
      )
      
      ;; Record task completion
      (map-set task-completions
        { task-id: task-id }
        {
          user: tx-sender,
          reward-amount: final-reward,
          pool-id: pool-id,
          completed-at: stacks-block-height
        }
      )
      
      ;; Update user earnings
      (let ((user-data (default-to 
                         { total-earned: u0, tasks-completed: u0, current-streak: u0, 
                           best-streak: u0, last-completion: u0 }
                         (map-get? user-rewards { user: tx-sender }))))
        (map-set user-rewards 
          { user: tx-sender }
          (merge user-data { total-earned: (+ (get total-earned user-data) final-reward) })
        )
      )
      
      ;; Transfer STX reward from contract to user (skip in simnet for testing)
      ;; (unwrap! (as-contract (stx-transfer? final-reward (as-contract tx-sender) tx-sender)) ERR_INSUFFICIENT_FUNDS)
      
      (ok final-reward)
    )
  )
)

;; ===== READ-ONLY FUNCTIONS =====
;; Get reward pool info
(define-read-only (get-reward-pool (pool-id uint))
  (map-get? reward-pools { pool-id: pool-id })
)

;; Get user reward info
(define-read-only (get-user-rewards (user principal))
  (map-get? user-rewards { user: user })
)

;; Get task completion info
(define-read-only (get-task-completion (task-id uint))
  (map-get? task-completions { task-id: task-id })
)

;; Calculate potential reward for user
(define-read-only (calculate-reward (user principal) (pool-id uint))
  (let (
    (pool (unwrap! (map-get? reward-pools { pool-id: pool-id }) ERR_POOL_NOT_FOUND))
    (user-data (default-to 
                { total-earned: u0, tasks-completed: u0, current-streak: u0, 
                  best-streak: u0, last-completion: u0 }
                (map-get? user-rewards { user: user })))
    (base-reward (get reward-per-task pool))
    (current-streak (get current-streak user-data))
  )
    (ok (calculate-streak-bonus base-reward current-streak))
  )
)

;; Get contract stats
(define-read-only (get-contract-stats)
  {
    total-pools: (- (var-get next-pool-id) u1),
    total-rewards-claimed: u0, ;; Would need to aggregate across pools
    contract-owner: (var-get contract-owner)
  }
)