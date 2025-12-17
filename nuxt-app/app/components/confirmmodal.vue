<template>
  <div
    v-if="modelValue"
    class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
  >
    <div class="bg-white rounded-lg shadow-2xl p-6 w-80">
      <h3 class="text-lg font-bold mb-3 text-center">{{ title }}</h3>
      <p class="mb-4 text-red-600" v-html="message"></p>
      <p v-if="error" class="text-red-600 mb-2">{{ error }}</p>
      <div class="flex gap-3">
        <button
          type="button"
          @click="onCancel"
          class="flex-1 bg-red-600 text-white py-2 rounded-lg"
        >
          {{ cancelText }}
        </button>
        <button
          type="button"
          @click="onConfirm"
          class="flex-1 bg-green-600 text-white py-2 rounded-lg"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineProps, defineEmits } from "vue";

// ========== Props: ตั้งค่า Modal ==========
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: "ยืนยัน" },
  message: { type: String, default: "" },
  error: { type: String, default: "" },
  confirmText: { type: String, default: "ยืนยัน" },
  cancelText: { type: String, default: "ยกเลิก" },
});

// ========== Emits: ส่งเหตุการณ์กลับ ==========
const emit = defineEmits(["update:modelValue", "confirm"]);

// ========== ฟังก์ชันปิด Modal ==========
/** ปิด Modal เมื่อกดปุ่มยกเลิก */
function onCancel() {
  emit("update:modelValue", false);
}

// ========== ฟังก์ชันยืนยัน ==========
/** ส่งเหตุการณ์ confirm เมื่อกดปุ่มยืนยัน */
function onConfirm() {
  emit("confirm");
}
</script>
