# Day 10: Digital Certificate System

A blockchain-based system for issuing, managing, and verifying tamper-proof digital certificates. Perfect for educational institutions, training organizations, and certification bodies.

## 🌟 Features

### Smart Contract Capabilities
- **Certificate Issuance**: Issue certificates with recipient details, course info, and metadata
- **Verification System**: Verify certificate authenticity and validity
- **Revocation Management**: Revoke certificates when necessary
- **Authorization Control**: Manage who can issue certificates
- **Immutable Records**: All certificates stored permanently on blockchain
- **Hash Verification**: Cryptographic hashes prevent tampering

### Frontend Features
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Wallet Integration**: Connect with MetaMask and other wallets
- **Real-time Updates**: Live certificate data and verification
- **User Dashboard**: View personal certificates and issued certificates
- **Verification Portal**: Public certificate verification interface
- **Issue Management**: Easy certificate issuance for authorized users

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MetaMask or compatible wallet
- Base Sepolia ETH for transactions

### Smart Contract Deployment

1. **Install Dependencies**
```bash
npm install @openzeppelin/contracts
```

2. **Deploy Contract**
```bash
# Using Hardhat
npx hardhat run scripts/deploy.js --network base-sepolia

# Using Foundry
forge create DigitalCertificate --rpc-url https://sepolia.base.org --private-key YOUR_PRIVATE_KEY
```

3. **Verify on BaseScan**
```bash
npx hardhat verify --network base-sepolia DEPLOYED_CONTRACT_ADDRESS
```
