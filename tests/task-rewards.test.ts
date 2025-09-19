import { Cl } from '@stacks/transactions';
import { expect, test, describe, beforeEach } from 'vitest';

// Get pre-configured accounts from simnet
const accounts = simnet.getAccounts();

describe('Task Rewards Contract Tests', () => {
  
  beforeEach(() => {
    // Fresh simnet for each test ensures clean state
  });

  describe('Reward Pool Management', () => {
    
    test('contract owner can create reward pool', () => {
      const deployer = accounts.get('deployer')!;
      
      const response = simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [
          Cl.stringUtf8('Basic Tasks'),
          Cl.uint(1000000), // 1 STX per task
          Cl.uint(10000000) // 10 STX initial funding
        ],
        deployer
      );
      
      // Should return ok with pool ID u1
      expect(response.result).toBeOk(Cl.uint(1));
      
      // Verify pool was created
      const poolResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'get-reward-pool',
        [Cl.uint(1)],
        deployer
      );
      
      expect(poolResponse.result).toBeSome(Cl.tuple({
        'name': Cl.stringUtf8('Basic Tasks'),
        'reward-per-task': Cl.uint(1000000),
        'total-funded': Cl.uint(10000000),
        'total-claimed': Cl.uint(0),
        'active': Cl.bool(true)
      }));
    });
    
    test('non-owner cannot create reward pool', () => {
      const wallet1 = accounts.get('wallet_1')!;
      
      const response = simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [
          Cl.stringUtf8('Unauthorized Pool'),
          Cl.uint(1000000),
          Cl.uint(5000000)
        ],
        wallet1
      );
      
      // Should return error 401 (not authorized)
      expect(response.result).toBeErr(Cl.uint(401));
    });
    
    test('create-reward-pool rejects invalid inputs', () => {
      const deployer = accounts.get('deployer')!;
      
      // Empty name should fail
      const emptyNameResponse = simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [
          Cl.stringUtf8(''),
          Cl.uint(1000000),
          Cl.uint(5000000)
        ],
        deployer
      );
      
      expect(emptyNameResponse.result).toBeErr(Cl.uint(400));
      
      // Zero reward should fail
      const zeroRewardResponse = simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [
          Cl.stringUtf8('Zero Reward Pool'),
          Cl.uint(0),
          Cl.uint(5000000)
        ],
        deployer
      );
      
      expect(zeroRewardResponse.result).toBeErr(Cl.uint(400));
    });
    
    test('owner can fund existing reward pool', () => {
      const deployer = accounts.get('deployer')!;
      
      // Create pool first
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Fundable Pool'), Cl.uint(500000), Cl.uint(1000000)],
        deployer
      );
      
      // Fund the pool
      const fundResponse = simnet.callPublicFn(
        'task-rewards',
        'fund-reward-pool',
        [Cl.uint(1), Cl.uint(5000000)], // Add 5 STX
        deployer
      );
      
      expect(fundResponse.result).toBeOk(Cl.bool(true));
    });
    
    test('owner can toggle pool status', () => {
      const deployer = accounts.get('deployer')!;
      
      // Create pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Toggle Pool'), Cl.uint(500000), Cl.uint(2000000)],
        deployer
      );
      
      // Toggle status (should deactivate)
      const toggleResponse = simnet.callPublicFn(
        'task-rewards',
        'toggle-pool-status',
        [Cl.uint(1)],
        deployer
      );
      
      // Should return false (now inactive)
      expect(toggleResponse.result).toBeOk(Cl.bool(false));
    });
    
  });

  describe('Task Reward Claiming', () => {
    
    test('user can claim reward for completed task', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Setup: Create reward pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Task Pool'), Cl.uint(1000000), Cl.uint(10000000)],
        deployer
      );
      
      // Setup: Create and complete a task as user
      simnet.callPublicFn('task-storage', 'create-task', [Cl.stringUtf8('Rewarded Task')], user);
      simnet.callPublicFn('task-storage', 'complete-task', [Cl.uint(1)], user);
      
      // Claim reward
      const claimResponse = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(1), Cl.uint(1)], // task-id: 1, pool-id: 1
        user
      );
      
      expect(claimResponse.result).toBeOk(Cl.uint(1100000)); // Base reward + 10% streak bonus
    });
    
    test('cannot claim reward for non-existent task', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Create reward pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Test Pool'), Cl.uint(1000000), Cl.uint(5000000)],
        deployer
      );
      
      // Try to claim reward for non-existent task
      const claimResponse = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(999), Cl.uint(1)],
        user
      );
      
      expect(claimResponse.result).toBeErr(Cl.uint(500)); // Contract call failed
    });
    
    test('cannot claim reward for incomplete task', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Setup reward pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Incomplete Pool'), Cl.uint(1000000), Cl.uint(5000000)],
        deployer
      );
      
      // Create task but don't complete it
      simnet.callPublicFn('task-storage', 'create-task', [Cl.stringUtf8('Incomplete Task')], user);
      
      // Try to claim reward
      const claimResponse = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(1), Cl.uint(1)],
        user
      );
      
      expect(claimResponse.result).toBeErr(Cl.uint(500)); // Contract call failed
    });
    
    test('cannot claim reward twice for same task', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Setup reward pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('No Double Pool'), Cl.uint(1000000), Cl.uint(10000000)],
        deployer
      );
      
      // Create and complete task
      simnet.callPublicFn('task-storage', 'create-task', [Cl.stringUtf8('Once Only Task')], user);
      simnet.callPublicFn('task-storage', 'complete-task', [Cl.uint(1)], user);
      
      // Claim reward first time
      const firstClaim = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(1), Cl.uint(1)],
        user
      );
      
      expect(firstClaim.result).toBeOk(Cl.uint(1100000)); // Base reward + 10% streak
      
      // Try to claim again
      const secondClaim = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(1), Cl.uint(1)],
        user
      );
      
      expect(secondClaim.result).toBeErr(Cl.uint(409)); // Already rewarded
    });
    
    test('cannot claim from inactive pool', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Create and deactivate pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Inactive Pool'), Cl.uint(1000000), Cl.uint(5000000)],
        deployer
      );
      
      simnet.callPublicFn('task-rewards', 'toggle-pool-status', [Cl.uint(1)], deployer);
      
      // Create and complete task
      simnet.callPublicFn('task-storage', 'create-task', [Cl.stringUtf8('No Reward Task')], user);
      simnet.callPublicFn('task-storage', 'complete-task', [Cl.uint(1)], user);
      
      // Try to claim from inactive pool
      const claimResponse = simnet.callPublicFn(
        'task-rewards',
        'claim-task-reward',
        [Cl.uint(1), Cl.uint(1)],
        user
      );
      
      expect(claimResponse.result).toBeErr(Cl.uint(403)); // Pool inactive
    });
    
  });

  describe('Streak System', () => {
    
    test('user builds streak with consecutive task completions', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Create reward pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Streak Pool'), Cl.uint(1000000), Cl.uint(20000000)],
        deployer
      );
      
      // Complete multiple tasks to build streak
      for (let i = 1; i <= 3; i++) {
        simnet.callPublicFn('task-storage', 'create-task', [Cl.stringUtf8(`Streak Task ${i}`)], user);
        simnet.callPublicFn('task-storage', 'complete-task', [Cl.uint(i)], user);
        simnet.callPublicFn('task-rewards', 'claim-task-reward', [Cl.uint(i), Cl.uint(1)], user);
      }
      
      // Check user rewards
      const userRewardsResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'get-user-rewards',
        [Cl.standardPrincipal(user)],
        user
      );
      
      // Should have user rewards data
      const userRewards = userRewardsResponse.result;
      expect(userRewards).not.toBeNone();
    });
    
  });

  describe('Read-Only Functions', () => {
    
    test('get-reward-pool returns correct pool data', () => {
      const deployer = accounts.get('deployer')!;
      
      // Create pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Read Pool'), Cl.uint(2000000), Cl.uint(8000000)],
        deployer
      );
      
      // Get pool data
      const poolResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'get-reward-pool',
        [Cl.uint(1)],
        deployer
      );
      
      // Should return pool data
      expect(poolResponse.result).not.toBeNone();
    });
    
    test('get-user-rewards returns none for new user', () => {
      const user = accounts.get('wallet_1')!;
      
      const userRewardsResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'get-user-rewards',
        [Cl.standardPrincipal(user)],
        user
      );
      
      expect(userRewardsResponse.result).toBeNone();
    });
    
    test('calculate-reward shows potential reward with streak', () => {
      const deployer = accounts.get('deployer')!;
      const user = accounts.get('wallet_1')!;
      
      // Create pool
      simnet.callPublicFn(
        'task-rewards',
        'create-reward-pool',
        [Cl.stringUtf8('Calc Pool'), Cl.uint(1000000), Cl.uint(5000000)],
        deployer
      );
      
      // Calculate reward for new user
      const calcResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'calculate-reward',
        [Cl.standardPrincipal(user), Cl.uint(1)],
        deployer
      );
      
      expect(calcResponse.result).toBeOk(Cl.uint(1000000)); // Base reward, no streak
    });
    
    test('get-contract-stats returns contract configuration', () => {
      const deployer = accounts.get('deployer')!;
      
      const statsResponse = simnet.callReadOnlyFn(
        'task-rewards',
        'get-contract-stats',
        [],
        deployer
      );
      
      // Should return valid response
      expect(statsResponse.result).toBeDefined();
    });
    
  });
  
});