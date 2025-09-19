# StacksChain Task Ledger Protocol

## Overview

StacksChain Task Ledger Protocol is an **On-Chain To-Do Manager** built on the Stacks blockchain. This project provides a decentralized solution for managing tasks and to-do items directly on the blockchain, ensuring transparency, immutability, and decentralized ownership of task data.

## Features

- **Decentralized Task Management**: Store and manage tasks directly on the Stacks blockchain
- **Immutable Task Records**: All task operations are recorded permanently on-chain
- **Smart Contract Integration**: Built using Clarity smart contracts for secure task operations
- **Comprehensive Testing**: Full test suite using Vitest and Clarinet SDK
- **Development Tools**: Integrated with Clarinet for local development and testing

## Project Structure

```
StacksChain-Task-Ledger-Protocol/
├── contracts/              # Clarity smart contracts
├── tests/                  # Test files
├── settings/               # Network configuration files
│   ├── Devnet.toml
│   ├── Mainnet.toml
│   └── Testnet.toml
├── .vscode/                # VS Code configuration
├── Clarinet.toml           # Clarinet project configuration
├── package.json            # Node.js dependencies
├── package-lock.json       # Locked dependency versions
├── tsconfig.json           # TypeScript configuration
├── vitest.config.js        # Vitest test configuration
└── info.txt                # Project information
```

## Prerequisites

Before getting started, ensure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** (comes with Node.js)
- **Clarinet** (Stacks development tool)
- **Git** (for version control)

### Installing Clarinet

Follow the official Clarinet installation guide:
```bash
# On macOS/Linux
curl -L https://github.com/hirosystems/clarinet/releases/latest/download/clarinet-linux-x64.tar.gz | tar xz
sudo mv clarinet /usr/local/bin

# On Windows
# Download the latest release from GitHub and add to PATH
```

## Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd StacksChain-Task-Ledger-Protocol
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Verify installation**:
   ```bash
   clarinet --version
   npm --version
   ```

## Usage

### Development

1. **Start Clarinet console**:
   ```bash
   clarinet console
   ```

2. **Run tests**:
   ```bash
   # Run all tests
   npm test
   
   # Run tests with coverage and cost analysis
   npm run test:report
   
   # Watch mode for continuous testing
   npm run test:watch
   ```

3. **Deploy to different networks**:
   ```bash
   # Deploy to devnet
   clarinet deploy --devnet
   
   # Deploy to testnet
   clarinet deploy --testnet
   ```

### Smart Contract Development

1. **Add new contracts**:
   - Create `.clar` files in the `contracts/` directory
   - Update `Clarinet.toml` to register new contracts

2. **Test contracts**:
   - Write tests in the `tests/` directory using TypeScript
   - Use the Clarinet SDK for comprehensive testing

## Testing

This project uses Vitest with the Clarinet environment for testing:

- **Unit Tests**: Test individual contract functions
- **Integration Tests**: Test contract interactions
- **Coverage Reports**: Generate test coverage reports
- **Cost Analysis**: Analyze transaction costs

### Available Test Commands

```bash
# Run tests once
npm test

# Run tests with detailed reporting
npm run test:report

# Watch files and re-run tests on changes
npm run test:watch
```

## Configuration

### Network Settings

The project includes configuration for multiple networks:

- **Devnet**: Local development network (`settings/Devnet.toml`)
- **Testnet**: Stacks testnet (`settings/Testnet.toml`)
- **Mainnet**: Stacks mainnet (`settings/Mainnet.toml`)

### Clarinet Configuration

The `Clarinet.toml` file contains:
- Project metadata
- Contract definitions
- Analysis settings
- Security check configurations

## Dependencies

This project uses the following key dependencies:

- **@hirosystems/clarinet-sdk**: Clarinet SDK for testing and development
- **@stacks/transactions**: Stacks transaction utilities
- **vitest**: Modern testing framework
- **vitest-environment-clarinet**: Clarinet environment for Vitest
- **chokidar-cli**: File watching for development

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and add tests
4. Run the test suite: `npm test`
5. Commit your changes: `git commit -m 'Add feature'`
6. Push to the branch: `git push origin feature-name`
7. Submit a pull request

## Security

This project includes security analysis through Clarinet's check-checker:

- **Trusted Sender Checks**: Validates transaction senders
- **Trusted Caller Checks**: Validates contract callers
- **Callee Filter**: Filters untrusted data in private functions

For more information, visit: [Clarinet Safety Checks](https://www.hiro.so/blog/new-safety-checks-in-clarinet)

## License

This project is licensed under the ISC License.

## Resources

- [Stacks Documentation](https://docs.stacks.co/)
- [Clarity Language Reference](https://docs.stacks.co/clarity/)
- [Clarinet Documentation](https://github.com/hirosystems/clarinet)
- [Stacks Blockchain Explorer](https://explorer.stacks.co/)

## Support

For questions and support:
- Create an issue in this repository
- Join the Stacks community on Discord
- Check the official Stacks documentation

---

**Note**: This is a blockchain-based application. Always test thoroughly on devnet and testnet before deploying to mainnet.