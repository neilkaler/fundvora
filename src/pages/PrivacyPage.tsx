import React from 'react';
import { motion } from 'motion/react';
import { Shield, Lock, Eye, FileText, ArrowLeft } from 'lucide-react';

interface PrivacyPageProps {
  onBack: () => void;
}

export default function PrivacyPage({ onBack }: PrivacyPageProps) {
  return (
    <div className="min-h-screen bg-main-bg text-main-text p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <button 
          onClick={onBack}
          className="flex items-center space-x-2 text-muted-text hover:text-gold transition-colors mb-8"
        >
          <ArrowLeft size={20} />
          <span>Back</span>
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass p-8 md:p-12 rounded-3xl border border-main-text/10"
        >
          <div className="flex items-center space-x-4 mb-8">
            <div className="w-12 h-12 bg-gold/20 rounded-2xl flex items-center justify-center text-gold">
              <Shield size={24} />
            </div>
            <h1 className="text-4xl font-display font-bold text-main-text">Privacy Policy</h1>
          </div>

          <div className="space-y-8 text-muted-text leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <Eye size={20} className="text-teal-accent" />
                <span>Information We Collect</span>
              </h2>
              <p>
                At Fundvora, we take your privacy seriously. We collect information you provide directly to us, such as when you create an account, update your profile, or use our financial tracking tools. This includes your username, email address, and the financial data you input into the app.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <Lock size={20} className="text-gold" />
                <span>How We Use Your Data</span>
              </h2>
              <p>
                Your data is used exclusively to provide and improve the Fundvora experience. We use it to:
              </p>
              <ul className="list-disc ml-6 mt-2 space-y-2">
                <li>Personalize your dashboard and financial insights.</li>
                <li>Track your progress towards savings goals.</li>
                <li>Facilitate social features like challenges and leaderboards.</li>
                <li>Send important service updates and alerts.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <FileText size={20} className="text-blue-400" />
                <span>Data Security</span>
              </h2>
              <p>
                We implement industry-standard security measures to protect your information. Your financial data is encrypted and stored securely. We do not sell your personal information to third parties.
              </p>
            </section>

            <section className="pt-8">
              <p className="text-sm italic">
                Last updated: February 2026. This is a placeholder policy for the Fundvora platform. Please contact support for more detailed information.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
