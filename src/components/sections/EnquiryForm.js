"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { primaryContact } from "@/data/site";
import { WhatsappIcon } from "@/components/ui/SocialIcons";
import { SITE_DEPARTMENT } from "@/lib/constants";
import enquiriesServices from "@/lib/services/enquiriesServices";

const types = [
  { value: "admission", label: "Admission" },
  { value: "general", label: "General" },
  { value: "other", label: "Other" },
];

// Same fields as the enquiry API
const initial = { name: "", email: "", phone: "", type: "admission", subject: "", message: "" };

const phoneDigits = (phone) => phone.replace(/\D/g, "").slice(-10);

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Please enter your name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address";
  if (!/^[6-9]\d{9}$/.test(phoneDigits(v.phone))) e.phone = "Enter a valid 10-digit mobile number";
  if (!v.message.trim()) e.message = "Please enter your message";
  return e;
}

export default function EnquiryForm({ compact = false, onDone }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | done | error

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    const res = await enquiriesServices.submitEnquiry(SITE_DEPARTMENT, {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: phoneDigits(values.phone),
      type: values.type,
      subject: values.subject.trim(),
      message: values.message.trim(),
    });
    if (!res.success) {
      setStatus("error");
      return;
    }
    setStatus("done");
    onDone?.();
  }

  const whatsappText = encodeURIComponent(
    `Enquiry\nName: ${values.name}\nPhone: ${values.phone}\nEmail: ${values.email}\nType: ${values.type}\nSubject: ${values.subject}\n${values.message}`
  );

  const field = (k) =>
    `w-full rounded-xl border bg-cream px-4 py-3 text-sm text-maroon-900 outline-none transition placeholder:text-muted focus:bg-ivory focus:ring-4 ${
      errors[k] ? "border-saffron-500 focus:ring-saffron-100" : "border-line focus:border-maroon-600 focus:ring-maroon-600/10"
    }`;

  const err = (k) =>
    errors[k] ? <p className="mt-1 text-xs font-medium text-saffron-600">{errors[k]}</p> : null;

  return (
    <AnimatePresence mode="wait">
      {status === "done" ? (
        <motion.div
          key="done"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center rounded-2xl bg-leaf-100 p-8 text-center"
        >
          <CheckCircle2 className="h-16 w-16 text-leaf-500" />
          <h4 className="mt-4 text-xl font-bold text-maroon-900">Thank you, {values.name.trim().split(" ")[0]}!</h4>
          <p className="mt-2 text-sm text-muted">
            Your enquiry has been received. Our team will contact you shortly.
          </p>
          <a
            href={`https://wa.me/${primaryContact.whatsapp}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-leaf-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-maroon-900"
          >
            <WhatsappIcon className="h-4 w-4" /> Also send on WhatsApp
          </a>
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2" exit={{ opacity: 0 }}>
          <div>
            <input className={field("name")} placeholder="Name *" autoComplete="name" maxLength={100} value={values.name} onChange={set("name")} aria-label="Name" />
            {err("name")}
          </div>
          <div>
            <input className={field("email")} placeholder="Email *" type="email" autoComplete="email" maxLength={100} value={values.email} onChange={set("email")} aria-label="Email" />
            {err("email")}
          </div>
          <div>
            <input className={field("phone")} placeholder="Mobile Number *" type="tel" autoComplete="tel" maxLength={16} value={values.phone} onChange={set("phone")} aria-label="Mobile number" />
            {err("phone")}
          </div>
          <div>
            <select className={field("type")} value={values.type} onChange={set("type")} aria-label="Enquiry type">
              {types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <input className={field("subject")} placeholder="Subject" maxLength={255} value={values.subject} onChange={set("subject")} aria-label="Subject" />
          </div>
          <div className="sm:col-span-2">
            <textarea className={field("message")} rows={compact ? 3 : 4} placeholder="Your message *" value={values.message} onChange={set("message")} aria-label="Message" />
            {err("message")}
          </div>
          {status === "error" && (
            <p className="text-sm font-medium text-saffron-600 sm:col-span-2">
              Something went wrong. Please call us at {primaryContact.phone}.
            </p>
          )}
          <button
            type="submit"
            disabled={status === "sending"}
            className="group inline-flex items-center justify-center gap-2 rounded-md bg-maroon-800 px-6 py-3.5 font-bold text-white shadow-lg shadow-maroon-900/10 transition hover:-translate-y-0.5 disabled:opacity-70 sm:col-span-2"
          >
            {status === "sending" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-4 w-4 transition group-hover:translate-x-1" />}
            {status === "sending" ? "Submitting..." : "Submit Enquiry"}
          </button>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
