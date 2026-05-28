'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import {
  ShieldCheck,
  QrCode,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  User,
  Phone,
  Search,
  AlertCircle,
} from 'lucide-react';
import { formatDateTime, formatTime, getStatusLabel, getStatusColor } from '@/lib/utils';

interface User {
  id: string;
  name: string;
  role: string;
  department: string | null;
}

interface VerificationResult {
  success: boolean;
  error?: string;
  visitor?: {
    id: string;
    name: string;
    phone: string;
    company: string | null;
    code_status: string;
    code_expires_at: string;
  };
  booking?: {
    id: string;
    title: string;
    status: string;
    start_time: string;
    end_time: string;
    room: {
      name: string;
      floor: string;
    };
    organizer: {
      name: string;
      department: string | null;
    };
  };
}

export default function SecurityPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [visitorCode, setVisitorCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.user) {
          router.push('/');
        } else {
          if (data.user.role !== 'admin' && data.user.role !== 'security') {
            router.push('/rooms');
            return;
          }
          setUser(data.user);
        }
      })
      .catch(() => {
        router.push('/');
      });
  }, [router]);

  const handleVerify = async () => {
    if (!visitorCode.trim()) {
      setError('请输入访客码');
      return;
    }

    try {
      setError('');
      setResult(null);
      setSuccessMessage('');
      setVerifying(true);

      const res = await fetch('/api/visitors/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_code: visitorCode.trim().toUpperCase() }),
      });

      const data = await res.json();

      if (data.success) {
        setResult({
          success: true,
          visitor: data.data.visitor,
          booking: data.data.booking,
        });
      } else {
        setResult({
          success: false,
          error: data.error,
          visitor: data.visitor,
        });
      }
    } catch (err) {
      setError('核验失败，请稍后重试');
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckin = async () => {
    if (!result?.success) return;

    try {
      setCheckingIn(true);
      setError('');

      const res = await fetch('/api/visitors/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_code: visitorCode.trim().toUpperCase() }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccessMessage(`访客 ${data.data.visitor.name} 签到成功！`);
        setVisitorCode('');
        setResult(null);
      } else {
        setError(data.error || '签到失败');
      }
    } catch (err) {
      setError('签到失败，请稍后重试');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (result?.success) {
        handleCheckin();
      } else {
        handleVerify();
      }
    }
  };

  const resetForm = () => {
    setVisitorCode('');
    setResult(null);
    setError('');
    setSuccessMessage('');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-4">
            <ShieldCheck className="h-10 w-10 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">访客核验</h1>
          <p className="mt-2 text-gray-600">核验访客通行码并完成签到</p>
        </div>

        {successMessage && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-green-500" />
              <span className="text-green-700 font-medium">{successMessage}</span>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              输入访客码
            </label>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <QrCode className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={visitorCode}
                  onChange={(e) => setVisitorCode(e.target.value.toUpperCase())}
                  onKeyPress={handleKeyPress}
                  placeholder="请输入访客码，如: VC123456"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono text-lg tracking-wider"
                  disabled={checkingIn}
                />
              </div>
              <button
                onClick={handleVerify}
                disabled={verifying || checkingIn || !visitorCode.trim()}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="h-5 w-5" />
                {verifying ? '核验中...' : '核验'}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="text-red-700">{error}</span>
              </div>
            </div>
          )}

          {result && (
            <div className="border-t border-gray-200 pt-6">
              {result.success ? (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle2 className="h-6 w-6 text-green-500" />
                    <span className="text-green-700 font-semibold text-lg">
                      核验成功
                    </span>
                  </div>

                  {result.visitor && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-3">
                        访客信息
                      </h4>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-gray-700">
                          <User className="h-4 w-4 text-gray-400" />
                          <span className="font-medium">{result.visitor.name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Phone className="h-4 w-4 text-gray-400" />
                          <span>{result.visitor.phone}</span>
                        </div>
                        {result.visitor.company && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Building2 className="h-4 w-4 text-gray-400" />
                            <span>{result.visitor.company}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(result.visitor.code_status)}`}
                          >
                            {getStatusLabel(result.visitor.code_status)}
                          </span>
                          <span className="text-sm text-gray-500">
                            有效期至: {formatDateTime(new Date(result.visitor.code_expires_at))}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {result.booking && (
                    <div className="bg-blue-50 rounded-lg p-4 mb-6">
                      <h4 className="text-sm font-medium text-blue-700 mb-3">
                        预约信息
                      </h4>
                      <div className="space-y-2 text-gray-700">
                        <div className="font-medium text-lg">
                          {result.booking.title}
                        </div>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-gray-400" />
                          <span>
                            {result.booking.room.name} ({result.booking.room.floor})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <span>
                            {formatTime(new Date(result.booking.start_time))} -{' '}
                            {formatTime(new Date(result.booking.end_time))}
                          </span>
                        </div>
                        <div className="text-sm text-gray-500">
                          预约人: {result.booking.organizer.name}
                          {result.booking.organizer.department &&
                            ` (${result.booking.organizer.department})`}
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleCheckin}
                    disabled={checkingIn}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg font-medium"
                  >
                    <CheckCircle2 className="h-6 w-6" />
                    {checkingIn ? '签到中...' : '确认签到'}
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <XCircle className="h-6 w-6 text-red-500" />
                    <span className="text-red-700 font-semibold text-lg">
                      核验失败
                    </span>
                  </div>

                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-red-700">
                      {result.error || '访客码无效'}
                    </p>
                    {result.visitor && (
                      <div className="mt-3 pt-3 border-t border-red-200">
                        <p className="text-sm text-gray-600">
                          访客: {result.visitor.name}
                        </p>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${getStatusColor(result.visitor.code_status)}`}
                        >
                          {getStatusLabel(result.visitor.code_status)}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={resetForm}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    重新核验
                  </button>
                </div>
              )}
            </div>
          )}

          {!result && !error && (
            <div className="border-t border-gray-200 pt-6 text-center text-gray-500">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-3">
                <QrCode className="h-8 w-8 text-gray-400" />
              </div>
              <p>请输入访客码进行核验</p>
              <p className="text-sm text-gray-400 mt-1">
                访客码通常以 VC 开头，如: VC123456
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
