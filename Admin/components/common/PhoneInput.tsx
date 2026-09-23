"use client"

import React from "react"
import BasePhoneInput, { isValidPhoneNumber, parsePhoneNumber } from "react-phone-number-input"
import "react-phone-number-input/style.css"

interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  placeholder?: string
  className?: string
  error?: string
  required?: boolean
  label?: string
  inputClassName?: string
}

export function PhoneInput({
  value,
  onChange,
  disabled = false,
  placeholder = "Enter phone number",
  className = "",
  error = "",
  required = false,
  label = "",
  inputClassName = "",
}: PhoneInputProps) {

  const handlePhoneChange = (val: string | undefined) => {
    if (!val) {
      onChange("")
      return
    }

    try {
      // Validate that only numbers and leading + are present
      const cleanVal = val.replace(/[^\d+]/g, "")

      const parsed = parsePhoneNumber(cleanVal)
      if (parsed && parsed.country) {
        // Enforce country-specific length bounds to prevent entering extra digits.
        // E.164 national numbers maximum is 15 digits, but country-specific limits can be checked.
        // We can inspect if the number is already too long by checking if parsed.isValid() is false
        // and if it exceeds standard max lengths (e.g. 10 for India, 10 for US, etc.).
        const nationalNum = parsed.nationalNumber

        // General guard: truncate national numbers longer than 15 digits
        if (nationalNum.length > 15) {
          onChange(parsed.number.slice(0, 18))
          return
        }
      }

      onChange(cleanVal)
    } catch (err) {
      onChange(val)
    }
  }

  return (
    <div className={`space-y-1.5 w-full ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative rounded-lg shadow-sm">
        <BasePhoneInput
          placeholder={placeholder}
          value={value}
          onChange={handlePhoneChange}
          defaultCountry="IN"
          disabled={disabled}
          className={cn(
            inputClassName || "w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus-within:ring-1 focus-within:ring-[#813BF4] focus-within:border-[#813BF4] h-11 transition-all",
            error ? "border-red-300 focus-within:ring-red-500 focus-within:border-red-500" : "",
            disabled ? "opacity-60 cursor-not-allowed bg-gray-100" : ""
          )}
        />
      </div>
      {error && (
        <p className="text-xs text-red-500 font-semibold mt-1">
          {error}
        </p>
      )}
    </div>
  )
}

// Simple class utility helper locally to avoid imports mismatch
function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ")
}
