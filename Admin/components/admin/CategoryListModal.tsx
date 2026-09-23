"use client"

import React, { useState } from "react"
import { Input, Pagination } from "antd"
import { Edit2, Trash2, Plus, X, Loader2 } from "lucide-react"
import { showToast } from "@/lib/toast"
import { usePermission } from "@/hooks/usePermission"
import {
  useGetManageCategoriesQuery,
  useDeleteCategoryMutation,
} from "@/lib/redux/features/products/productsApi"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ConfirmationModal } from "@/components/ui/ConfirmationModal"
import { CategoryFormModal } from "./CategoryFormModal"

interface CategoryListModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CategoryListModal({ open, onOpenChange }: CategoryListModalProps) {
  const { hasPermission } = usePermission()

  // State queries
  const [currentPage, setCurrentPage] = useState(1)
  const [search, setSearch] = useState("")
  const [pageSize] = useState(5) // Smaller limit fits better in a modal list view

  const { data: resData, isLoading, refetch } = useGetManageCategoriesQuery(
    {
      page: currentPage,
      limit: pageSize,
      search: search || undefined,
      sortBy: "name",
      sortOrder: "asc",
    },
    { skip: !open }
  )

  const categories = resData?.data?.categories || []
  const pagination = resData?.data?.pagination || { total: 0, totalPages: 1 }

  // Child modal states
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<{ id: string; name: string } | null>(null)

  // Delete modal states
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null)

  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation()

  const handleCreateClick = () => {
    if (!hasPermission("products.create") && !hasPermission("products.full_access")) {
      showToast.error("You do not have permission to create categories")
      return
    }
    setSelectedCategory(null)
    setIsFormOpen(true)
  }

  const handleEditClick = (cat: any) => {
    if (!hasPermission("products.edit") && !hasPermission("products.full_access")) {
      showToast.error("You do not have permission to edit categories")
      return
    }
    setSelectedCategory(cat)
    setIsFormOpen(true)
  }

  const handleDeleteClick = (id: string) => {
    if (!hasPermission("products.delete") && !hasPermission("products.full_access")) {
      showToast.error("You do not have permission to delete categories")
      return
    }
    setCategoryToDelete(id)
    setIsDeleteOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return
    try {
      await deleteCategory(categoryToDelete).unwrap()
      showToast.success("Category deleted successfully")
      setIsDeleteOpen(false)
      setCategoryToDelete(null)
      refetch()
    } catch (err: any) {
      const msg = err.message || err.error?.message || "Failed to delete category"
      if (err.error?.code === "CATEGORY_IN_USE" || msg.includes("currently in use")) {
        showToast.error("This category cannot be deleted because it is currently in use by one or more products.")
      } else {
        showToast.error(msg)
      }
    }
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    } catch {
      return "—"
    }
  }

  const showCreateBtn = hasPermission("products.create") || hasPermission("products.full_access")
  const showEditBtn = hasPermission("products.edit") || hasPermission("products.full_access")
  const showDeleteBtn = hasPermission("products.delete") || hasPermission("products.full_access")

  return (
    <>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent className="sm:max-w-[700px] rounded-2xl border border-gray-100 shadow-2xl p-6 overflow-hidden flex flex-col max-h-[85vh] bg-white">
          <AlertDialogHeader className="pb-4 border-b border-gray-100 flex flex-row items-center justify-between">
            <AlertDialogTitle className="text-xl font-bold text-gray-900 flex items-center justify-between w-full">
              <span>Category List</span>
              <button
                onClick={() => onOpenChange(false)}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </AlertDialogTitle>
          </AlertDialogHeader>

          {/* Controls toolbar */}
          <div className="flex justify-between items-center gap-4 py-4">
            <Input
              placeholder="Search category..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="max-w-xs h-10 text-sm border-gray-200 rounded-lg focus:ring-1 focus:ring-[#813BF4]"
            />
            {showCreateBtn && (
              <Button
                onClick={handleCreateClick}
                className="h-10 px-4 bg-[#813BF4] hover:bg-[#6b25db] text-white font-bold rounded-lg text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Create Category
              </Button>
            )}
          </div>

          {/* Categories Grid Table */}
          <div className="flex-1 overflow-y-auto border border-gray-100 rounded-xl mb-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs font-bold uppercase tracking-wider border-b border-gray-100">
                  <th className="py-3 px-5">Category Name</th>
                  <th className="py-3 px-5">Created Date</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={3} className="py-10 text-center text-gray-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#813BF4]" />
                        Loading categories...
                      </div>
                    </td>
                  </tr>
                ) : categories.length > 0 ? (
                  categories.map((c: any) => (
                    <tr key={c.id} className="hover:bg-gray-50/30 transition-colors">
                      <td className="py-3 px-5 font-semibold text-gray-900">{c.name}</td>
                      <td className="py-3 px-5 text-gray-500">{formatDate(c.createdAt)}</td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {showEditBtn && c.name.toUpperCase() !== 'MAIN' && (
                            <button
                              onClick={() => handleEditClick(c)}
                              className="p-1 text-gray-400 hover:text-[#813BF4] hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                          )}
                          {showDeleteBtn && c.name.toUpperCase() !== 'MAIN' && (
                            <button
                              onClick={() => handleDeleteClick(c.id)}
                              className="p-1 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-gray-400 font-semibold">
                      No categories found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Modal pagination footer */}
          {!isLoading && pagination.total > 0 && (
            <div className="flex justify-end p-2 border-t border-gray-100 bg-white">
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={pagination.total}
                onChange={(page) => setCurrentPage(page)}
                showSizeChanger={false}
                simple
              />
            </div>
          )}
        </AlertDialogContent>
      </AlertDialog>

      {/* Child Category edit/create Form Modal */}
      <CategoryFormModal
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        category={selectedCategory}
        onSaved={refetch}
      />

      {/* Reusable delete confirmation modal */}
      <ConfirmationModal
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onConfirm={handleDeleteConfirm}
        title="Delete Category"
        description="Are you sure you want to delete this category? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        isLoading={isDeleting}
      />
    </>
  )
}
