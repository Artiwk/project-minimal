<template>
  <div class="bg-white w-full min-h-screen flex justify-center items-center">
    <div
      class="bg-white px-8 py-6 rounded-lg border shadow-lg flex flex-col items-center gap-y-6"
    >
      <div class="mb-4 justify-start w-full flex">
        <button @click="goback"><< ย้อนกลับ</button>
      </div>

      <h1 class="text-3xl font-bold mt-3">เข้าสู่ระบบ</h1>

      <form @submit.prevent="handleSubmit" class="flex flex-col gap-3 w-80">
        <!-- อีเมล -->
        <div class="flex flex-col mb-4">
          <label class="font-medium">อีเมล</label>
          <input
            type="email"
            v-model="form.email"
            placeholder="อีเมล"
            class="px-3 py-2 border rounded-lg"
            required
          />
        </div>

        <!-- รหัสผ่าน -->
        <div class="flex flex-col mb-4">
          <label class="font-medium">รหัสผ่าน</label>
          <input
            type="password"
            v-model="form.password"
            placeholder="รหัสผ่าน"
            class="px-3 py-2 border rounded-lg"
            required
          />
        </div>

        <!-- แสดง error -->
        <p v-if="error" class="text-red-600 font-medium">{{ error }}</p>

        <!-- ปุ่มเข้าสู่ระบบ -->
        <button
          type="submit"
          class="bg-blue-600 text-white font-bold text-lg py-2 rounded-lg shadow hover:bg-blue-700 transition"
        >
          เข้าสู่ระบบ
        </button>

        <p class="text-center">
          คุณยังไม่มีบัญชี?
          <a href="/register" class="text-blue-600 font-bold">สมัครสมาชิก</a>
        </p>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";

// ========== Router สำหรับนำทาง ==========
const router = useRouter();

// ========== ข้อมูลแบบฟอร์ม ==========
const form = ref({
  email: "",
  password: "",
});

// ========== ข้อความแสดงข้อผิดพลาด ==========
const error = ref("");

// ========== ฟังก์ชันส่งแบบฟอร์ม ==========
/** ส่งข้อมูลเข้าสู่ระบบไปเซิร์ฟเวอร์ */
async function handleSubmit() {
  error.value = "";

  // ตรวจสอบค่าว่าง
  if (!form.value.email || !form.value.password) {
    error.value = "กรุณากรอกอีเมลและรหัสผ่าน";
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form.value),
    });

    const data = await res.json();

    if (!res.ok || !data.token) {
      error.value = data.message || "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
      return;
    }

    // เก็บ token และข้อมูลผู้ใช้ใน localStorage
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.user.role);
    localStorage.setItem("username", data.user.username);

    // นำทางไปตามบทบาท
    const role = data.user.role;
    router.push(
      role === "admin" ? "/admin" : role === "director" ? "/director" : "/evaluation"
    );
  } catch (err) {
    console.error("Login error:", err);
    error.value = "เกิดข้อผิดพลาดในการเชื่อมต่อ";
  }
}

// ========== ฟังก์ชันนำทาง ==========
/** กลับไปหน้าแรก */
function goback() {
  router.push("/");
}

// ========== Lifecycle Hooks ==========
/** เมื่อโหลดหน้า: ตรวจสอบ token และนำทางถ้ามีการเข้าสู่ระบบแล้ว */
onMounted(() => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) return;

  router.push(
    role === "admin" ? "/admin" : role === "director" ? "/director" : "/evaluation"
  );
});
</script>
