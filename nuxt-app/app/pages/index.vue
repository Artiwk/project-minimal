<template>
  <div class="bg-white w-full min-h-screen flex justify-center items-center">
    <div class="flex flex-col gap-4">
      <div class="box-item size-30 bg-red flex flex-col items-center">
        <h1 class="text-5xl font-bold">สวัสดี และยินดีต้อนรับสู่เว็บไซต์ของเรา!</h1>
        <p class="text-2xl font-light text-center mt-4">
          ตัวอย่างการพัฒนาระบบประเมินบุคลากรด้วยระบบเทคโนโลยีสารสนเทศ<br>สมัยใหม่
        </p>
      </div>
      <div class="flex flex-row justify-center items-center gap-4">
        <a
          href="/login"
          class="bg-blue-600 text-white text-xl px-4 py-2 rounded-lg shadow-lg"
          >เข้าสู่ระบบ</a
        >
        <a
          href="/register"
          class="bg-white text-blue-600 border border-2 border-blue-600 text-xl px-4 py-2 rounded-lg shadow-lg"
          >สมัครสมาชิก</a
        >
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";

// ========================================
// 1. Router Setup
// ========================================
const router = useRouter();

// ========================================
// 2. LIFECYCLE HOOKS
// ========================================

/**
 * ตรวจสอบ token เมื่อโหลดหน้า
 * ถ้ามี token และ role แล้ว ให้นำทางไปหน้าที่เหมาะสม:
 * - admin → /admin
 * - director → /director
 * - อื่นๆ → /evaluation
 */
onMounted(() => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (token) {
    // ตรวจสอบ role และนำทางไปยังหน้าที่เหมาะสม
    if (role === "admin") {
      router.push("/admin");
    } else if (role === "director") {
      router.push("/director");
    } else {
      router.push("/evaluation");
    }
  }
});
</script>
