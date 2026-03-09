import React from 'react';
import { motion } from 'motion/react';
import { Scale, Gavel, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';

interface TermsPageProps {
  onBack: () => void;
}

export default function TermsPage({ onBack }: TermsPageProps) {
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
            <div className="w-12 h-12 bg-teal-accent/20 rounded-2xl flex items-center justify-center text-teal-accent">
              <Scale size={24} />
            </div>
            <h1 className="text-4xl font-display font-bold text-main-text">Terms of Service</h1>
          </div>

          <div className="space-y-8 text-muted-text leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <Gavel size={20} className="text-gold" />
                <span>Agreement to Terms</span>
              </h2>
              <p>
                By accessing or using Fundvora, you agree to be bound by these Terms of Service. If you do not agree to all of these terms, do not use the application. Fundvora is designed for educational and personal financial tracking purposes.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <CheckCircle size={20} className="text-emerald-400" />
                <span>User Responsibilities</span>
              </h2>
              <p>
                You are responsible for maintaining the confidentiality of your account and password. You agree to provide accurate information and to update it as necessary. You are solely responsible for all activities that occur under your account.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-main-text mb-4 flex items-center space-x-2">
                <AlertCircle size={20} className="text-orange-accent" />
                <span>Disclaimer</span>
              </h2>
              <p>
                Fundvora is not a financial institution. The insights and tools provided are for informational purposes only and do not constitute professional financial advice. Always consult with a qualified professional for significant financial decisions.
              </p>
            </section>

            <section className="pt-8">
              <p className="text-sm italic">
                Last updated: February 2026. These terms are subject to change. Continued use of the app constitutes acceptance of any modifications.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
