"use client";

import { useState, type SubmitEvent } from "react";

export type CustomerInfo = {
  name: string;
  email: string;
  phone: string;
};

type Props = {
  submitting: boolean;
  onSubmit: (info: CustomerInfo) => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_LENGTH = 10;

/** 0812345678 -> 081-234-5678 (ใส่ - หลังหลักที่ 3 และ 6) */
function formatPhone(digits: string) {
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** validate */
function validate({ name, email, phone }: CustomerInfo) {
  const errors: Partial<CustomerInfo> = {};
  if (name.trim().length < 2) errors.name = "กรุณากรอกชื่อ-นามสกุล";
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = "รูปแบบอีเมลไม่ถูกต้อง";
  if (phone.length !== PHONE_LENGTH) errors.phone = `กรุณากรอกเบอร์โทรศัพท์ให้ครบ ${PHONE_LENGTH} หลัก`;
  return errors;
}

export function CustomerForm({ submitting, onSubmit }: Props) {
  const [info, setInfo] = useState<CustomerInfo>({ name: "", email: "", phone: "" });
  const [errors, setErrors] = useState<Partial<CustomerInfo>>({});

  const fields = [
    { key: "name", label: "ชื่อ-นามสกุล", type: "text" },
    { key: "email", label: "อีเมล", type: "email" },
    { key: "phone", label: "เบอร์โทรศัพท์", type: "tel" },
  ] as const;

  const handleChange = (key: keyof CustomerInfo, value: string) => {
    // เบอร์โทรเฉพาะตัวเลข ไม่เกิน 10 หลัก
    const cleaned = key === "phone" ? value.replace(/\D/g, "").slice(0, PHONE_LENGTH) : value;
    setInfo({ ...info, [key]: cleaned });

    if (errors[key]) {
      const remaining = { ...errors };
      delete remaining[key];
      setErrors(remaining);
    }
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(info);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(info);
  };

  return (
    <form id="customer-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
      {fields.map((field) => {
        const error = errors[field.key];

        return (
          <label key={field.key} className="block space-y-1.5">
            <span className="text-sm text-body">
              {field.label} <span className="text-red-600">*</span>
            </span>
            <input
              type={field.type}
              value={field.key === "phone" ? formatPhone(info.phone) : info[field.key]}
              disabled={submitting}
              aria-invalid={Boolean(error)}
              inputMode={field.key === "phone" ? "numeric" : undefined}
              maxLength={field.key === "phone" ? PHONE_LENGTH + 2 : undefined}
              onChange={(e) => handleChange(field.key, e.target.value)}
              className={`w-full rounded-xl border bg-page px-4 py-3 text-base outline-none transition disabled:bg-card disabled:opacity-60 ${
                error ? "border-red-400 focus:border-red-500" : "border-line-strong focus:border-brand-500"
              }`}
            />
            {error && <span className="block text-xs text-red-600">{error}</span>}
          </label>
        );
      })}
    </form>
  );
}
