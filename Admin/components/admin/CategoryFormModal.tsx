"use client"

import React, { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Loader2 } from "lucide-react"
import { showToast } from "@/lib/toast"
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from "@/lib/redux/features/products/productsApi"
import { AppModal } from "@/components/ui/AppModal"
import { Button } from "@/components/ui/button"

const categoryFormSchema = z.object({
  name: z
    .string()
    .min(1, "Category name is required")
    .max(100, "Category name must be at most 100 characters")
    .trim(),
})

type CategoryFormValues = z.infer<typeof categoryFormSchema>

interface CategoryFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  category: { id: string; name: string } | null
  onSaved: () => void
}

export function CategoryFormModal({
  open,
  onOpenChange,
  category,
  onSaved,
}: CategoryFormModalProps) {
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation()
  const [updateCategory, { isLoading: isUpdating }] = useUpdateCategoryMutation()

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
    },
  })

  // Prefill when category changes
  useEffect(() => {
    if (category) {
      setValue("name", category.name)
    } else {
      reset({ name: "" })
    }
  }, [category, setValue, reset, open])

  const onSubmit = async (data: CategoryFormValues) => {
    try {
      if (category) {
        await updateCategory({ id: category.id, name: data.name }).unwrap()
        showToast.success("Category updated successfully")
      } else {
        await createCategory({ name: data.name }).unwrap()
        showToast.success("Category created successfully")
      }
      onSaved()
      onOpenChange(false)
    } catch (err: any) {
      const msg = err.message || err.error?.message || "Failed to save category"
      if (msg.includes("Category name must be unique") || err.error?.code === "DUPLICATE_CATEGORY") {
        showToast.error("Category name already exists")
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
      title={category ? "Edit Category" : "Create Category"}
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
            form="category-form"
            disabled={isLoading}
            className="h-10 px-5 bg-[#813BF4] hover:bg-[#6b25db] text-white font-bold rounded-lg text-sm flex items-center gap-2 transition-colors cursor-pointer"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {category ? "Save Changes" : "Create"}
          </Button>
        </div>
      }
    >
      <form id="category-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
            Category Name*
          </label>
          <input
            type="text"
            placeholder="Enter category name"
            {...register("name")}
            disabled={isLoading}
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
