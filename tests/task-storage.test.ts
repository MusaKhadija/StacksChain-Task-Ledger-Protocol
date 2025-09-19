import { Cl } from '@stacks/transactions';
import { expect, test, describe } from 'vitest';

// Get pre-configured accounts from simnet
const accounts = simnet.getAccounts();

describe('Task Storage Contract Tests', () => {
  
  test('get-task returns none for non-existent tasks', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Try to get a task that doesn't exist
    const response = simnet.callReadOnlyFn(
      'task-storage',
      'get-task', 
      [Cl.uint(999)],
      deployer
    );
    
    // Should return none for non-existent task
    expect(response.result).toBeNone();
  });

  test('get-user-task-count returns u0 for users who never created tasks', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Check task count for deployer who hasn't created any tasks yet
    const response = simnet.callReadOnlyFn(
      'task-storage',
      'get-user-task-count',
      [Cl.standardPrincipal(deployer)],
      deployer
    );
    
    // Should return u0
    expect(response.result).toBeUint(0);
  });

  test('get-next-task-id starts at u1', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Check initial task ID
    const response = simnet.callReadOnlyFn(
      'task-storage',
      'get-next-task-id',
      [],
      deployer
    );
    
    // Should start at u1
    expect(response.result).toBeUint(1);
  });

  test('create-task successfully creates a task and returns task ID', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Create a task
    const response = simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('My First Task')],
      deployer
    );
    
    // Should return ok with task ID u1
    expect(response.result).toBeOk(Cl.uint(1));
  });

  test('create-task rejects empty title', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Try to create task with empty title
    const response = simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('')],
      deployer
    );
    
    // Should return error 400 (invalid input)
    expect(response.result).toBeErr(Cl.uint(400));
  });

  test('create-task increments user task count and next task ID', () => {
    // Get the deployer account  
    const deployer = accounts.get('deployer')!;
    
    // Create first task
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Task 1')],
      deployer
    );
    
    // Create second task
    const response2 = simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Task 2')],
      deployer
    );
    
    // Second task should get ID u2
    expect(response2.result).toBeOk(Cl.uint(2));
    
    // Check user task count
    const countResponse = simnet.callReadOnlyFn(
      'task-storage',
      'get-user-task-count',
      [Cl.standardPrincipal(deployer)],
      deployer
    );
    
    expect(countResponse.result).toBeUint(2);
    
    // Check next task ID
    const nextIdResponse = simnet.callReadOnlyFn(
      'task-storage',
      'get-next-task-id',
      [],
      deployer
    );
    
    expect(nextIdResponse.result).toBeUint(3);
  });

  test('complete-task successfully completes a task by owner', () => {
    // Get accounts
    const deployer = accounts.get('deployer')!;
    
    // Create a task first (this will be task ID 1 in fresh test)
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Task to Complete')],
      deployer
    );
    
    // Complete the task using ID 1
    const completeResponse = simnet.callPublicFn(
      'task-storage',
      'complete-task',
      [Cl.uint(1)],
      deployer
    );
    
    // Should return ok(true)
    expect(completeResponse.result).toBeOk(Cl.bool(true));
  });

  test('complete-task rejects non-existent task', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Try to complete non-existent task
    const response = simnet.callPublicFn(
      'task-storage',
      'complete-task',
      [Cl.uint(999)],
      deployer
    );
    
    // Should return error 404 (not found)
    expect(response.result).toBeErr(Cl.uint(404));
  });

  test('complete-task rejects unauthorized user', () => {
    // Get accounts
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    
    // Deployer creates a task
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Deployer Task')],
      deployer
    );
    
    // wallet_1 tries to complete deployer's task (ID 1)
    const completeResponse = simnet.callPublicFn(
      'task-storage',
      'complete-task',
      [Cl.uint(1)],
      wallet1
    );
    
    // Should return error 403 (unauthorized)
    expect(completeResponse.result).toBeErr(Cl.uint(403));
  });

  test('complete-task rejects already completed task', () => {
    // Get the deployer account
    const deployer = accounts.get('deployer')!;
    
    // Create a task
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Task to Complete Twice')],
      deployer
    );
    
    // Complete the task first time (task ID 1)
    simnet.callPublicFn(
      'task-storage',
      'complete-task',
      [Cl.uint(1)],
      deployer
    );
    
    // Try to complete the same task again
    const secondCompleteResponse = simnet.callPublicFn(
      'task-storage',
      'complete-task',
      [Cl.uint(1)],
      deployer
    );
    
    // Should return error 409 (already completed)
    expect(secondCompleteResponse.result).toBeErr(Cl.uint(409));
  });

  test('tasks are specific to individual users', () => {
    // Get accounts
    const deployer = accounts.get('deployer')!;
    const wallet1 = accounts.get('wallet_1')!;
    const wallet2 = accounts.get('wallet_2')!;
    
    // Each user creates different numbers of tasks
    // Deployer creates 1 task
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Deployer Task 1')],
      deployer
    );
    
    // Wallet 1 creates 2 tasks
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Wallet1 Task 1')],
      wallet1
    );
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Wallet1 Task 2')],
      wallet1
    );
    
    // Wallet 2 creates 3 tasks
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Wallet2 Task 1')],
      wallet2
    );
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Wallet2 Task 2')],
      wallet2
    );
    simnet.callPublicFn(
      'task-storage',
      'create-task',
      [Cl.stringUtf8('Wallet2 Task 3')],
      wallet2
    );
    
    // Verify task counts are isolated per user
    const deployerCount = simnet.callReadOnlyFn(
      'task-storage',
      'get-user-task-count',
      [Cl.standardPrincipal(deployer)],
      deployer
    );
    expect(deployerCount.result).toBeUint(1);
    
    const wallet1Count = simnet.callReadOnlyFn(
      'task-storage',
      'get-user-task-count',
      [Cl.standardPrincipal(wallet1)],
      wallet1
    );
    expect(wallet1Count.result).toBeUint(2);
    
    const wallet2Count = simnet.callReadOnlyFn(
      'task-storage',
      'get-user-task-count',
      [Cl.standardPrincipal(wallet2)],
      wallet2
    );
    expect(wallet2Count.result).toBeUint(3);
  });

});