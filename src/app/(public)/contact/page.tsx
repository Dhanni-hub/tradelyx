"use client";

import React, { useState } from "react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassInput, GlassTextarea } from "@/components/ui/FormInputs";
import { GlassButton } from "@/components/ui/GlassButton";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 space-y-10">
      <div className="text-center space-y-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-[#4A9EFF]">
          Contact
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#F4F6FA]">
          Get in Touch
        </h1>
        <p className="text-base text-[#AAB6C7]">
          Questions about your account, Paystack billing, or platform access?
          Send us a message.
        </p>
      </div>

      <GlassCard level={2} className="p-6 sm:p-8">
        {submitted ? (
          <div className="text-center py-8 space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[rgba(22,163,106,0.2)] text-[#16A36A] text-xl font-bold">
              ✓
            </div>
            <h2 className="text-xl font-semibold text-[#F4F6FA]">
              Message received
            </h2>
            <p className="text-sm text-[#AAB6C7] max-w-md mx-auto">
              Thank you, {name}. Our support team will review your inquiry and
              respond to {email} as soon as possible.
            </p>
            <div className="pt-2">
              <GlassButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSubmitted(false);
                  setName("");
                  setEmail("");
                  setSubject("");
                  setMessage("");
                }}
              >
                Send another message
              </GlassButton>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <GlassInput
                label="Full Name"
                placeholder="Ada Lovelace"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <GlassInput
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <GlassInput
              label="Subject"
              placeholder="Billing, Account, or General Inquiry"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <GlassTextarea
              label="Message"
              placeholder="How can we help?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
            <GlassButton type="submit" variant="primary" className="w-full sm:w-auto">
              Send Message
            </GlassButton>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
