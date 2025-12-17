<template>
  <div class="bg-white w-full min-h-screen flex justify-center items-center">
    <div
      class="bg-white px-8 py-6 rounded-lg border shadow-lg flex flex-col items-center gap-y-6"
    >
      <div class="mb-4 justify-start w-full flex">
        <button @click="goback"><< ย้อนกลับ</button>
      </div>
      <h1 class="text-3xl font-bold mt-3">สมัครสมาชิก</h1>

      <form @submit.prevent="handleSubmit" class="flex flex-col gap-3 w-auto">
        <div class="flex flex-col items-center space-y-2">
          <div
            class="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center relative overflow-hidden mb-4 cursor-pointer"
          >
            <img
              v-if="imagePreview"
              :src="imagePreview"
              class="w-full h-full object-cover"
              alt="Profile Preview"
            />
            <div v-if="!imagePreview" class="text-gray-400 text-sm text-center pointer-events-none">
              <span>คลิกเพื่อเลือกรูป</span><br />
              <span class="text-xs">(.jpg, .png)</span>
            </div>
            <input
              ref="fileInput"
              type="file"
              accept="image/jpeg,image/png"
              @change="onFileChange"
              class="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
          <p v-if="fieldErrors.image" class="text-red-600 text-xs">{{ fieldErrors.image }}</p>
        </div>

        <div class="flex flex-row gap-4">
          <!-- ชื่อจริง -->
          <div class="flex flex-col gap-1">
            <label class="font-medium">ชื่อจริง</label>
            <input
              v-model="form.firstname"
              type="text"
              placeholder="ชื่อจริง"
              class="px-2 py-1 border rounded-lg"
            />
            <p v-if="fieldErrors.firstname" class="text-red-600 text-xs">{{ fieldErrors.firstname }}</p>
          </div>

          <!-- นามสกุล -->
          <div class="flex flex-col gap-1">
            <label class="font-medium">นามสกุล</label>
            <input
              v-model="form.lastname"
              type="text"
              placeholder="นามสกุล"
              class="px-2 py-1 border rounded-lg"
            />
            <p v-if="fieldErrors.lastname" class="text-red-600 text-xs">{{ fieldErrors.lastname }}</p>
          </div>
        </div>

        <!-- แผนก -->
        <div class="flex flex-col gap-1">
          <label class="font-medium">แผนก</label>
          <input
            v-model="form.department"
            type="text"
            placeholder="แผนก"
            class="px-2 py-1 border rounded-lg"
          />
        </div>

        <!-- เลขบัตรประชาชน -->
        <div class="flex flex-col gap-1">
          <label class="font-medium">เลขบัตรประชาชน</label>
          <input
            v-model="form.idcard"
            type="text"
            inputmode="numeric"
            maxlength="13"
            placeholder="เลขบัตรประชาชน 13 หลัก"
            class="px-2 py-1 border rounded-lg"
          />
          <p v-if="fieldErrors.idcard" class="text-red-600 text-xs">{{ fieldErrors.idcard }}</p>
        </div>

        <!-- อีเมล -->
        <div class="flex flex-col gap-1">
          <label class="font-medium">อีเมล</label>
          <input
            v-model="form.email"
            type="email"
            placeholder="อีเมล"
            class="px-2 py-1 border rounded-lg"
          />
          <p v-if="fieldErrors.email" class="text-red-600 text-xs">{{ fieldErrors.email }}</p>
        </div>

        <!-- รหัสผ่าน -->
        <div class="flex flex-col gap-1">
          <label class="font-medium">รหัสผ่าน</label>
          <input
            v-model="form.password"
            type="password"
            minlength="6"
            placeholder="รหัสผ่าน 6 หลักขึ้นไป"
            class="px-2 py-1 border rounded-lg"
          />
          <p v-if="fieldErrors.password" class="text-red-600 text-xs">{{ fieldErrors.password }}</p>
        </div>

        <!-- ยืนยันรหัสผ่าน -->
        <div class="flex flex-col gap-1">
          <label class="font-medium">ยืนยันรหัสผ่าน</label>
          <input
            v-model="form.confirmpassword"
            type="password"
            minlength="6"
            placeholder="ยืนยันรหัสผ่าน"
            class="px-2 py-1 border rounded-lg"
          />
          <p v-if="fieldErrors.confirmpassword" class="text-red-600 text-xs">{{ fieldErrors.confirmpassword }}</p>
        </div>

        <!-- ข้อความแจ้งเตือน -->
        <div>
          <p v-if="success" class="text-green-600 font-medium">{{ success }}</p>
          <p v-if="error" class="text-red-600 font-medium">{{ error }}</p>
        </div>

        <!-- ปุ่มสมัคร -->
        <button
          type="submit"
          :disabled="isSubmitting"
          :class="[isSubmitting ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-700']"
          class="bg-blue-600 text-white font-bold text-lg py-1 rounded-lg shadow transition"
        >
          {{ isSubmitting ? 'กำลังสมัคร...' : 'สมัครสมาชิก' }}
        </button>

        <!-- ลิงก์ไปหน้า login -->
        <p class="text-center mt-2">
          คุณมีบัญชีแล้วหรือไม่?
          <a href="/login" class="text-blue-600 font-bold">เข้าสู่ระบบ</a>
        </p>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";

// ========================================
// 1. Router Setup
// ========================================
const router = useRouter();

// ========================================
// 2. Form Data
// ========================================
const form = ref({
  firstname: "",
  lastname: "",
  department: "",
  idcard: "",
  email: "",
  password: "",
  confirmpassword: "",
  image: "",
});

const imagePreview = ref(null);
const fileInput = ref(null);
const isSubmitting = ref(false);

// ========================================
// 3. Status Messages & Field Errors
// ========================================
const error = ref("");
const success = ref("");
const fieldErrors = ref({
  image: '',
  firstname: '',
  lastname: '',
  email: '',
  idcard: '',
  password: '',
  confirmpassword: ''
});

// ========================================
// FORM SUBMISSION FUNCTION
// ========================================

/**
 * ส่งแบบฟอร์มสมัครสมาชิก:
 * 1. ตรวจสอบทุกฟิลด์ (รูป, ชื่อ, นามสกุล, อีเมล, เลขบัตรประชาชน, รหัสผ่าน)
 * 2. ตรวจสอบรูปแบบ (email regex, idcard 13 digits)
 * 3. ตรวจสอบรหัสผ่านตรงกัน
 * 4. ป้องกัน double-submit
 * 5. ส่งข้อมูลไปเซิร์ฟเวอร์ด้วย Content-Type JSON
 * 6. หากสำเร็จ ให้นำทางไปหน้า login
 */
async function handleSubmit() {
  error.value = '';
  success.value = '';
  fieldErrors.value = { image: '', firstname: '', lastname: '', email: '', idcard: '', password: '', confirmpassword: '' };
  let hasError = false;

  // ========== ตรวจสอบรูปโปรไฟล์ (บังคับ) ==========
  if (!imagePreview.value) {
    fieldErrors.value.image = 'กรุณาแนบรูปโปรไฟล์';
    hasError = true;
  }

  // ========== ตรวจสอบชื่อ นามสกุล ==========
  const first = String(form.value.firstname || '').trim();
  const last = String(form.value.lastname || '').trim();
  if (!first) { fieldErrors.value.firstname = 'กรุณากรอกชื่อ'; hasError = true; }
  if (!last) { fieldErrors.value.lastname = 'กรุณากรอกนามสกุล'; hasError = true; }

  // ========== ตรวจสอบอีเมล ==========
  const email = String(form.value.email || '').trim();
  if (!email) {
    fieldErrors.value.email = 'กรุณากรอกอีเมล';
    hasError = true;
  } else {
    const emailRe = /^\S+@\S+\.\S+$/;
    if (!emailRe.test(email)) {
      fieldErrors.value.email = 'รูปแบบอีเมลไม่ถูกต้อง';
      hasError = true;
    }
  }

  // ========== ตรวจสอบเลขบัตรประชาชน ==========
  const idcard = String(form.value.idcard || '').trim();
  if (!idcard) {
    fieldErrors.value.idcard = 'กรุณากรอกเลขบัตรประชาชน';
    hasError = true;
  } else if (!/^\d{13}$/.test(idcard)) {
    fieldErrors.value.idcard = 'เลขบัตรต้องเป็นตัวเลข 13 หลัก';
    hasError = true;
  }

  // ========== ตรวจสอบรหัสผ่าน ==========
  const pwd = String(form.value.password || '');
  const pwdConfirm = String(form.value.confirmpassword || '');
  if (!pwd) {
    fieldErrors.value.password = 'กรุณากรอกรหัสผ่าน';
    hasError = true;
  } else if (pwd.length < 6) {
    fieldErrors.value.password = 'รหัสผ่านต้องมี 6 ตัวอักษรขึ้นไป';
    hasError = true;
  } else if (pwd !== pwdConfirm) {
    fieldErrors.value.confirmpassword = 'รหัสผ่านไม่ตรงกัน';
    hasError = true;
  }

  if (hasError) {
    error.value = 'กรุณาตรวจสอบข้อมูลที่กรอก';
    return;
  }

  // ========== ป้องกัน double-submit ==========
  isSubmitting.value = true;
  try {
    const res = await fetch("http://localhost:3000/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form.value),
    });

    const data = await res.json();
    console.log("Register Response:", data);

    if (res.status === 201) {
      success.value = "สมัครสมาชิกสำเร็จ";
      setTimeout(() => router.push("/login"), 1500);
      return;
    }

    if (res.status === 409) {
      error.value = data.error || "อีเมล หรือเลขบัตรประชาชนถูกใช้แล้ว";
      return;
    }

    error.value = data.error || (res.status >= 400 ? "เกิดข้อผิดพลาดในการสมัคร" : "ข้อผิดพลาดที่ไม่คาดคิด");
  } catch (err) {
    console.error(err);
    error.value = "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์";
  } finally {
    isSubmitting.value = false;
    // clear sensitive fields
    form.value.password = '';
    form.value.confirmpassword = '';
  }
}

// ========================================
// NAVIGATION FUNCTION
// ========================================

/**
 * กลับไปหน้าแรก
 */
function goback() {
  router.push("/");
}

// ========================================
// LIFECYCLE HOOKS
// ========================================

/**
 * เมื่อหน้าเพจโหลด:
 * ถ้ามี token อยู่แล้ว ให้นำทางไปตามบทบาท
 * (หลีกเลี่ยงการให้ผู้ใช้สมัครสมาชิกซ้ำ)
 */
onMounted(() => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) return;

  router.push(
    role === "admin"
      ? "/admin"
      : role === "director"
      ? "/director"
      : "/evaluation"
  );
});

function onFileChange(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    imagePreview.value = ev.target.result;
    form.value.image = ev.target.result; // store base64 in form
  };
  reader.readAsDataURL(file);
}
</script>