<template>
  <div class="bg-white w-full h-30 p-5 border shadow-lg">
    <nav class="flex justify-between items-center">
      <h1 class="text-2xl font-bold">{{ navbartopic }}</h1>
      <div>
        <ul class="flex flex-row items-center gap-x-4">
          <li>
            <p class="text-xl">
              สวัสดี,
              <span class="font-bold">{{ firstname }} {{ lastname }}</span>
            </p>
          </li>
          <li>
            <button
              class="bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg"
              @click="handleNavButton"
            >
              {{ navname || "สรุปสถิติ" }}
            </button>
          </li>
          <li>
            <button
              class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg"
              @click="logout"
            >
              ออกจากระบบ
            </button>
          </li>
        </ul>
      </div>
    </nav>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";

// ========== Router สำหรับนำทาง ==========
const router = useRouter();

// ========== Props และ Emits ==========
const emit = defineEmits(["navbutton"]);
const props = defineProps({ navname: { type: String, default: "" } });

// ========== ข้อมูลผู้ใช้ ==========
const firstname = ref("");
const lastname = ref("");
const navbartopic = ref("ผู้รับการประเมิน");

// ========== ฟังก์ชันตั้งค่าหัวข้อ ==========
/** กำหนดหัวข้อ navbar ตามบทบาทผู้ใช้ */
function setNavbartopicByRole(role) {
  const roleMap = {
    "admin": "งานบุคลากร",
    "director": "กรรมการประเมิน",
    "user": "ผู้รับการประเมิน",
  };
  navbartopic.value = roleMap[role?.toLowerCase()] || roleMap["user"];
}

// ========== ฟังก์ชันออกจากระบบ ==========
/** ลบ token และ role จากlocal Storage แล้วกลับหน้าแรก */
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  router.push("/");
}

// ========== ฟังก์ชันส่ง Emit ==========
/** ส่งเหตุการณ์ navbutton เมื่อกดปุ่ม */
function handleNavButton() {
  emit("navbutton");
}

// ========== Lifecycle Hooks ==========
/** เมื่อโหลดคอมโพเนนต์: ดึงข้อมูลผู้ใช้จาก API */
onMounted(async () => {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }

    const res = await fetch("/api/user", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      logout();
      return;
    }

    const data = await res.json();
    firstname.value = data?.user?.firstname || "";
    lastname.value = data?.user?.lastname || "";

    const role = data?.user?.role || localStorage.getItem("role") || "user";
    localStorage.setItem("role", role);
    setNavbartopicByRole(role);
  } catch (err) {
    console.error("Navbar load error:", err);
  }
});
</script>
