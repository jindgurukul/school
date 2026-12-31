/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- data is loaded in effects */
"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button, Flex, Spinner, Text, TextField } from "@radix-ui/themes";
import { AtSign, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import userServices from "@/lib/services/userServices";
import {
  USERNAME_REGEX,
  USERNAME_RULE,
  isOk,
  messageOf,
  normalizeUsername,
} from "./profileHelpers";

const CHECK_DELAY = 400;

/**
 * Username with live availability check and its own Save.
 * status: "same" | "invalid" | "checking" | "available" | "taken" | "error"
 */
const UsernameField = ({ savedUsername = "", token, onSaved }) => {
  const [value, setValue] = useState(savedUsername);
  const [status, setStatus] = useState("same");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const requestId = useRef(0);
  const timer = useRef(null);

  useEffect(() => {
    setValue(savedUsername);
    setStatus("same");
    setMessage("");
  }, [savedUsername]);

  const runCheck = async (username) => {
    const id = ++requestId.current;
    setStatus("checking");
    setMessage("");

    const res = await userServices.checkUsername(username, token);
    if (id !== requestId.current) return; // a newer check is running

    if (isOk(res)) {
      const available = res.data.available === true;
      setStatus(available ? "available" : res.data.message === "Username is already taken." ? "taken" : "invalid");
      setMessage(res.data.message || (available ? "Username is available." : ""));
    } else {
      setStatus("error");
      setMessage(messageOf(res, "Couldn't check this username."));
    }
  };

  useEffect(() => {
    clearTimeout(timer.current);

    if (value === savedUsername) {
      requestId.current++;
      setStatus("same");
      setMessage("");
      return;
    }
    if (!USERNAME_REGEX.test(value)) {
      requestId.current++;
      setStatus("invalid");
      setMessage(value ? USERNAME_RULE : "Username is required.");
      return;
    }

    setStatus("checking");
    timer.current = setTimeout(() => runCheck(value), CHECK_DELAY);
    return () => clearTimeout(timer.current);
  }, [value, savedUsername]);

  const save = async () => {
    setSaving(true);
    const res = await userServices.updateUsername(value, token);
    setSaving(false);

    if (isOk(res)) {
      const username = res.data.username || value;
      toast.success(res.data.message || "Username updated successfully.");
      onSaved?.(username);
      return;
    }

    const msg = messageOf(res, "Failed to update username.");
    toast.error(msg);
    if (res.status === 409) {
      // Taken after our check: show it and check again
      setStatus("taken");
      setMessage(msg);
      runCheck(value);
    } else {
      setStatus("invalid");
      setMessage(msg);
    }
  };

  const canSave = status === "available" && value !== savedUsername && !saving;

  const indicator =
    status === "checking" ? (
      <Spinner size="1" />
    ) : status === "available" ? (
      <CheckCircle2 size={16} color="var(--green-9)" />
    ) : status === "invalid" || status === "taken" || status === "error" ? (
      <XCircle size={16} color="var(--red-9)" />
    ) : null;

  const helpColor =
    status === "available" ? "green" : status === "same" || status === "checking" ? "gray" : "red";

  const helpText =
    status === "same"
      ? `Your profile handle: @${savedUsername || "—"}`
      : status === "checking"
        ? "Checking availability…"
        : message;

  return (
    <div>
      <Flex gap="2" align="start">
        <TextField.Root
          value={value}
          onChange={(e) => setValue(normalizeUsername(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && canSave && save()}
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          aria-label="Username"
          aria-invalid={status === "invalid" || status === "taken"}
          style={{ flex: 1, minWidth: 0 }}
        >
          <TextField.Slot>
            <AtSign size={14} />
          </TextField.Slot>
          {indicator && <TextField.Slot side="right">{indicator}</TextField.Slot>}
        </TextField.Root>

        <Button onClick={save} disabled={!canSave} loading={saving}>
          Save
        </Button>
      </Flex>

      <Text as="div" size="1" mt="1" color={helpColor}>
        {helpText}
      </Text>
    </div>
  );
};

export default UsernameField;
