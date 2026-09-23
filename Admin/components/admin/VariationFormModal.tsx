"use client"

import React, { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Loader2 } from "lucide-react"
import { showToast } from "@/lib/toast"
import {
  useCreateVariationMutation,
  useUpdateVariationMutation,
} from "@/lib/redux/features/products/productsApi"
import { AppModal } from "@/components/ui/AppModal"
import { Button } from "@/components/ui/button"

const variationFormSchema = z.object({
  name: z
    .string()
    .min(1, "Variation name is required")
    .max(15, "Variation name must be at most 15 characters")
    .trim(),
})

type VariationFormValues = z.infer<typeof variationFormSchema>

interface VariationFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  variation: { id: string; name: string } | null
  onSaved: () => void
}

export function VariationFormModal({
  open,
  onOpenChange,
  variation,
  onSaved,
}: VariationFormModalProps) {
  const [createVariation, { isLoading: isCreating }] = useCreateVariationMutation()
  const [updateVariation, { isLoading: isUpdating }] = useUpdateVariationMutation()

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<VariationFormValues>({
    resolver: zodResolver(variationFormSchema),
    defaultValues: {
      name: "",
    },
  })

  // Prefill when variation changes
  useEffect(() => {
    if (variation) {
      setValue("name", variation.name)
    } else {
      reset({ name: "" })
    }
  }, [variation, setValue, reset, open])

  const onSubmit = async (data: VariationFormValues) => {
    try {
      if (variation) {
        await updateVariation({ id: variation.id, name: data.name }).unwrap()
        showToast.success("Variation updated successfully")
      } else {
        await createVariation({ name: data.name }).unwrap()
        showToast.success("Variation created successfully")
      }
      onSaved()
      onOpenChange(false)
    } catch (err: any) {
      const msg = err.message || err.error?.message || "Failed to save variation"
      if (msg.includes("Variation name must be unique") || err.error?.code === "DUPLICATE_VARIATION") {
        showToast.error("Variation name already exists")
      } else {
        showToast.error(msg)
      }
    }
  }

  const isLoading = isCreating || isUpdating

  return (
    <AppModal
      open={open}
      onOpenChange={(val: boolean) => !isLoading && onOpenChange(val)}
      title={variation ? "Edit Variation" : "Create Variation"}
      footer={
        <div className="flex gap-2 justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={() => onOpenChange(false)}
            className="h-10 px-5 border border-gray-200 text-gray-700 font-bold rounded-lg text-sm transition-colors cursor-pointer hover:bg-gray-50 bg-white"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="variation-form"
            disabled={isLoading}
            className="h-10 px-5 bg-[#813BF4] hover:bg-[#6b25db] text-white font-bold rounded-lg text-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {variation ? "Save Changes" : "Create"}
          </Button>
        </div>
      }
    >
      <form id="variation-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Variation Name*
          </label>
          <input
            type="text"
            placeholder="Enter variation name"
            {...register("name")}
            disabled={isLoading}
            maxLength={15}
            className="w-full h-11 px-3 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-1 focus:ring-[#813BF4] focus:outline-none disabled:bg-gray-100 disabled:text-gray-500"
          />
          {errors.name && (
            <p className="text-xs text-red-600 font-semibold mt-1">{errors.name.message}</p>
          )}
        </div>
      </form>
    </AppModal>
  )
}
