"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDAO } from '@/contexts/DAOContext';
import Navbar from '@/components/Navbar';

export default function CreateProposalPage() {
  const { walletConnected, isAuthenticated, user, connectWallet, createClassElection, createProposal, classElectionContractAvailable } = useDAO();
  const router = useRouter();
  const [form, setForm] = useState({ type: 'class', title: '', description: '', durationDays: '7', invitedWallets: '', target: '', amount: '0', classSlug: '', className: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const classElectionEnabled = classElectionContractAvailable;

  useEffect(() => {
    const userClassSlug = user?.class?.slug;
    if (userClassSlug && !form.classSlug) {
      setForm((prev) => ({ ...prev, classSlug: userClassSlug }));
    }
  }, [user?.class?.slug, form.classSlug]);

  if (!walletConnected) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-slate-800/70 border border-slate-700 rounded-3xl p-10 text-center">
          <h1 className="text-3xl font-bold mb-4">Connect Your Wallet</h1>
          <p className="text-slate-300 mb-6">
            A wallet connection is required to create a proposal because the proposal must be signed on chain.
          </p>
          <button
            onClick={connectWallet}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold text-white"
          >
            Connect Wallet
          </button>
          <p className="mt-4 text-slate-400 text-sm">
            If you don't have a wallet connected yet, connect it and then return to this page.
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-slate-800/70 border border-slate-700 rounded-3xl p-10 text-center">
          <h1 className="text-3xl font-bold mb-4">Login Required</h1>
          <p className="text-slate-300 mb-6">
            You need to be logged in to submit a petition. Please register or sign in before creating a proposal.
          </p>
          <Link href="/login" className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold text-white">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.type === 'class' && !classElectionEnabled) {
      setError('Private class election creation is unavailable because the contract is not configured or not connected.');
      return;
    }
    if (form.type === 'class' && !form.classSlug.trim()) {
      setError('Please enter a class slug for the private class election.');
      return;
    }
    if (form.type === 'class' && !user?.class && !form.className.trim()) {
      setError('Please enter a class name for the private class election.');
      return;
    }
    setIsSubmitting(true);
    console.log('CreateProposalPage: submit start', form);
    try {
      if (form.type === 'public') {
        console.log('CreateProposalPage: creating public proposal');
        await createProposal({
          target: form.target || user?.walletAddress || '0x0000000000000000000000000000000000000000',
          amount: form.amount || '0',
          title: form.title,
          description: form.description,
          durationDays: Number(form.durationDays)
        });
      } else {
        console.log('CreateProposalPage: creating class election');
        await createClassElection({
          title: form.title,
          description: form.description,
          endAt: Date.now() + Number(form.durationDays) * 24 * 60 * 60 * 1000,
          invitedWallets: form.invitedWallets.split(',').map((item) => item.trim()).filter(Boolean),
          classSlug: form.classSlug.trim().toLowerCase(),
          className: form.className.trim() || undefined
        });
      }
      console.log('CreateProposalPage: creation succeeded');
      router.push('/proposals');
    } catch (error: any) {
      console.error('CreateProposalPage: creation failed', error);
      setError(error?.message || 'Failed to create proposal');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900">
      <Navbar />

      <div className="pt-20 pb-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 animate-fade-in">
            <Link
              href="/proposals"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-100 transition-colors mb-4"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Campus Petitions
            </Link>

            <h1 className="text-4xl font-bold text-slate-100 mb-4">Create University Proposal</h1>
          </div>

          {/* Form */}
          <div className="glass rounded-2xl p-8 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <form onSubmit={handleSubmit} className="space-y-8">
              <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100">
                <option value="class" disabled={!classElectionEnabled}>
                  Private class election{!classElectionEnabled ? ' (unavailable)' : ''}
                </option>
                <option value="public">Public student union proposal</option>
              </select>
              {form.type === 'class' && (
                <div className="space-y-2">
                  {user?.class ? (
                    <p className="text-sm text-slate-300">Using your assigned class: <span className="font-semibold text-slate-100">{user.class.name}</span></p>
                  ) : (
                    <div className="space-y-3">
                      <input
                        value={form.className}
                        onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100"
                        placeholder="Class name (e.g. Computer Science 101)"
                      />
                      <input
                        value={form.classSlug}
                        onChange={(e) => setForm((p) => ({ ...p, classSlug: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100"
                        placeholder="Class slug (e.g. cs101)"
                      />
                    </div>
                  )}
                  {!classElectionEnabled && (
                    <p className="mt-2 text-sm text-yellow-300">
                      Private class elections require the class election contract. Connect your wallet and verify NEXT_PUBLIC_CLASS_ELECTION_ADDRESS is set.
                    </p>
                  )}
                </div>
              )}
              <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" placeholder="Title" />
              <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={6} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" placeholder="Description" />
              <input type="number" min={1} max={30} value={form.durationDays} onChange={(e) => setForm((p) => ({ ...p, durationDays: e.target.value }))} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" />
              {form.type === 'class' ? (
                <textarea value={form.invitedWallets} onChange={(e) => setForm((p) => ({ ...p, invitedWallets: e.target.value }))} rows={4} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" placeholder="Invited wallets comma-separated" />
              ) : (
                <>
                  <input value={form.target} onChange={(e) => setForm((p) => ({ ...p, target: e.target.value }))} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" placeholder="Execution target address" />
                  <input value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600 rounded-xl text-slate-100" placeholder="ETH amount" />
                </>
              )}

              {error && <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4"><p className="text-red-400">{error}</p></div>}

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-8 py-4 bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 disabled:transform-none shadow-lg"
                >
                  {isSubmitting ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Creating Petition...
                    </div>
                  ) : (
                    '📝 Submit Petition'
                  )}
                </button>

                <Link
                  href="/proposals"
                  className="px-8 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-all duration-200 text-center"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>

          {/* Help Section */}
          <div className="mt-8 glass rounded-2xl p-6 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <h3 className="text-lg font-semibold text-slate-100 mb-4">Need Help?</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-slate-100 mb-2">Writing Effective Petitions</h4>
                <ul className="text-slate-400 text-sm space-y-1">
                  <li>• Be specific about objectives and outcomes</li>
                  <li>• Include implementation timeline</li>
                  <li>• Provide budget breakdown if applicable</li>
                  <li>• Consider potential risks and mitigation</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-100 mb-2">Getting Support</h4>
                <ul className="text-slate-400 text-sm space-y-1">
                  <li>• Discuss ideas in community forums</li>
                  <li>• Get feedback before submitting</li>
                  <li>• Join petition working groups</li>
                  <li>• Contact governance facilitators</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}