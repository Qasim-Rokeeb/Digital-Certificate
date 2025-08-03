import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Shield, Award, CheckCircle, XCircle, Users, FileText, Calendar, Hash } from 'lucide-react';

// Contract ABI (simplified - include the full ABI in production)
const CERTIFICATE_ABI = [
  "function issueCertificate(address _recipient, string _recipientName, string _courseName, string _issuerName, string _certificateData) external returns (uint256)",
  "function verifyCertificate(uint256 _certificateId) external view returns (bool isValid, tuple(uint256 id, string recipientName, string courseName, string issuerName, uint256 issueDate, bytes32 certificateHash, bool isValid, address issuer, address recipient) certificate)",
  "function getRecipientCertificates(address _recipient) external view returns (uint256[])",
  "function revokeCertificate(uint256 _certificateId) external",
  "function authorizeIssuer(address _issuer) external",
  "function isAuthorizedIssuer(address _issuer) external view returns (bool)",
  "function getTotalCertificates() external view returns (uint256)",
  "event CertificateIssued(uint256 indexed certificateId, address indexed recipient, address indexed issuer, string courseName, bytes32 certificateHash)",
  "event CertificateRevoked(uint256 indexed certificateId, address indexed issuer)"
];

const CONTRACT_ADDRESS = "YOUR_CONTRACT_ADDRESS_HERE";

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [recipientAddress, setRecipientAddress] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [courseName, setCourseName] = useState('');
  const [issuerName, setIssuerName] = useState('');
  const [certificateData, setCertificateData] = useState('');
  const [verifyId, setVerifyId] = useState('');
  
  // Data states
  const [verificationResult, setVerificationResult] = useState(null);
  const [userCertificates, setUserCertificates] = useState([]);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [totalCertificates, setTotalCertificates] = useState(0);

  useEffect(() => {
    checkWalletConnection();
  }, []);

  useEffect(() => {
    if (contract && account) {
      loadUserData();
    }
  }, [contract, account]);

  const checkWalletConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          await connectWallet();
        }
      } catch (error) {
        console.error('Error checking wallet connection:', error);
      }
    }
  };

  const connectWallet = async () => {
    try {
      setLoading(true);
      if (typeof window.ethereum === 'undefined') {
        alert('Please install MetaMask!');
        return;
      }

      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CERTIFICATE_ABI, signer);
      
      setProvider(provider);
      setSigner(signer);
      setContract(contract);
      setAccount(address);
      setIsConnected(true);
    } catch (error) {
      console.error('Error connecting wallet:', error);
      alert('Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      // Check if user is authorized issuer
      const authorized = await contract.isAuthorizedIssuer(account);
      setIsAuthorized(authorized);
      
      // Get user's certificates
      const certIds = await contract.getRecipientCertificates(account);
      const certificates = [];
      
      for (let id of certIds) {
        const [isValid, cert] = await contract.verifyCertificate(id);
        certificates.push({
          ...cert,
          isValid,
          issueDate: new Date(Number(cert.issueDate) * 1000)
        });
      }
      
      setUserCertificates(certificates);
      
      // Get total certificates
      const total = await contract.getTotalCertificates();
      setTotalCertificates(Number(total));
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const issueCertificate = async (e) => {
    e.preventDefault();
    if (!contract) return;
    
    try {
      setLoading(true);
      const tx = await contract.issueCertificate(
        recipientAddress,
        recipientName,
        courseName,
        issuerName,
        certificateData
      );
      
      await tx.wait();
      alert('Certificate issued successfully!');
      
      // Reset form
      setRecipientAddress('');
      setRecipientName('');
      setCourseName('');
      setIssuerName('');
      setCertificateData('');
      
      // Reload data
      await loadUserData();
    } catch (error) {
      console.error('Error issuing certificate:', error);
      alert('Failed to issue certificate: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyCertificate = async (e) => {
    e.preventDefault();
    if (!contract || !verifyId) return;
    
    try {
      setLoading(true);
      const [isValid, cert] = await contract.verifyCertificate(verifyId);
      
      setVerificationResult({
        isValid,
        certificate: {
          ...cert,
          issueDate: new Date(Number(cert.issueDate) * 1000)
        }
      });
    } catch (error) {
      console.error('Error verifying certificate:', error);
      setVerificationResult({
        isValid: false,
        error: 'Certificate not found or invalid ID'
      });
    } finally {
      setLoading(false);
    }
  };

  const revokeCertificate = async (certificateId) => {
    if (!contract) return;
    
    try {
      setLoading(true);
      const tx = await contract.revokeCertificate(certificateId);
      await tx.wait();
      alert('Certificate revoked successfully!');
      await loadUserData();
    } catch (error) {
      console.error('Error revoking certificate:', error);
      alert('Failed to revoke certificate: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <Shield className="mx-auto h-16 w-16 text-indigo-600 mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Digital Certificates</h1>
            <p className="text-gray-600 mb-8">Issue and verify tamper-proof digital certificates on the blockchain</p>
            <button
              onClick={connectWallet}
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-lg transition duration-200"
            >
              {loading ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-indigo-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Digital Certificates</h1>
                <p className="text-gray-600">Connected: {account.slice(0, 6)}...{account.slice(-4)}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">Total Certificates</div>
              <div className="text-2xl font-bold text-indigo-600">{totalCertificates}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Issue Certificate (Only for authorized issuers) */}
          {isAuthorized && (
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center space-x-2 mb-6">
                <Award className="h-6 w-6 text-green-600" />
                <h2 className="text-xl font-bold text-gray-900">Issue Certificate</h2>
              </div>
              
              <form onSubmit={issueCertificate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Recipient Address
                  </label>
                  <input
                    type="text"
                    value={recipientAddress}
                    onChange={(e) => setRecipientAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="0x..."
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="John Doe"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course/Program Name
                  </label>
                  <input
                    type="text"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Blockchain Development Course"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Issuer Organization
                  </label>
                  <input
                    type="text"
                    value={issuerName}
                    onChange={(e) => setIssuerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="University of Blockchain"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Additional Data
                  </label>
                  <textarea
                    value={certificateData}
                    onChange={(e) => setCertificateData(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    rows="3"
                    placeholder="Grade: A+, Completion Date: 2024-01-15"
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
                >
                  {loading ? 'Issuing...' : 'Issue Certificate'}
                </button>
              </form>
            </div>
          )}

          {/* Verify Certificate */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-2 mb-6">
              <FileText className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">Verify Certificate</h2>
            </div>
            
            <form onSubmit={verifyCertificate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Certificate ID
                </label>
                <input
                  type="number"
                  value={verifyId}
                  onChange={(e) => setVerifyId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter certificate ID"
                  min="1"
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold py-2 px-4 rounded-lg transition duration-200"
              >
                {loading ? 'Verifying...' : 'Verify Certificate'}
              </button>
            </form>

            {/* Verification Result */}
            {verificationResult && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-2 mb-3">
                  {verificationResult.isValid ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <span className={`font-semibold ${
                    verificationResult.isValid ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {verificationResult.isValid ? 'Valid Certificate' : 'Invalid Certificate'}
                  </span>
                </div>
                
                {verificationResult.isValid && verificationResult.certificate && (
                  <div className="space-y-2 text-sm">
                    <div><strong>ID:</strong> {verificationResult.certificate.id.toString()}</div>
                    <div><strong>Recipient:</strong> {verificationResult.certificate.recipientName}</div>
                    <div><strong>Course:</strong> {verificationResult.certificate.courseName}</div>
                    <div><strong>Issuer:</strong> {verificationResult.certificate.issuerName}</div>
                    <div><strong>Issue Date:</strong> {verificationResult.certificate.issueDate.toLocaleDateString()}</div>
                    <div className="flex items-center space-x-1">
                      <Hash className="h-4 w-4" />
                      <span className="font-mono text-xs">{verificationResult.certificate.certificateHash}</span>
                    </div>
                  </div>
                )}
                
                {verificationResult.error && (
                  <div className="text-red-600 text-sm">{verificationResult.error}</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* User Certificates */}
        <div className="mt-8 bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center space-x-2 mb-6">
            <Users className="h-6 w-6 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">My Certificates</h2>
            <span className="bg-purple-100 text-purple-800 text-xs font-semibold px-2 py-1 rounded-full">
              {userCertificates.length}
            </span>
          </div>
          
          {userCertificates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Award className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No certificates found for your address</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userCertificates.map((cert) => (
                <div
                  key={cert.id.toString()}
                  className={`border rounded-lg p-4 ${
                    cert.isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                      {cert.isValid ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600" />
                      )}
                      <span className="font-semibold">Certificate #{cert.id.toString()}</span>
                    </div>
                    {cert.isValid && cert.issuer.toLowerCase() === account.toLowerCase() && (
                      <button
                        onClick={() => revokeCertificate(cert.id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-1 text-sm">
                    <div><strong>Course:</strong> {cert.courseName}</div>
                    <div><strong>Issuer:</strong> {cert.issuerName}</div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>{cert.issueDate.toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;