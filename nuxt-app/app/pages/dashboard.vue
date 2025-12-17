<template>
  <navbar @navbutton="goback" navname="ย้อนกลับ" />

  <div class="w-full min-h-screen p-6">
    <div v-if="isLoading" class="text-center text-lg font-semibold py-10">
      กำลังโหลดข้อมูล...
    </div>

    <div v-else-if="errorMsg" class="text-red-600 font-bold text-center py-10">
      {{ errorMsg }}
    </div>

    <div v-else>
      <div class="grid grid-cols-3 gap-4">
        <div
          v-for="e in orderedEvaluations"
          :key="e.id"
          class="box-content p-4 flex flex-col items-start border rounded-lg shadow-lg"
        >
          <div class="flex items-center gap-4">
            <img
              v-if="e.image"
              :src="e.image"
              class="w-16 h-16 object-cover rounded-full border"
            />
            <div>
              <p class="text-xl font-bold">{{ e.name }}</p>
              <p class="text-sm text-gray-500">แผนก {{ e.department }}</p>
            </div>
          </div>

          <div class="mt-4">
            <p class="text-base font-thin text-gray-600">
              คะแนนเฉลี่ย:
              <template v-if="summariesMap[e.id]?.avgScore != null">
                <template v-if="(summariesMap[e.id]?.responses ?? 0) >= responsesNeeded">
                  <span class="font-bold">{{ summariesMap[e.id].avgScore }}</span>
                </template>
                <template v-else>
                  <span class="font-bold text-gray-700">ยังไม่ครบการประเมิน</span>
                </template>
              </template>
              <template v-else>
                <span class="font-bold">ยังไม่มี</span>
              </template>
            </p>
            <p class="text-base text-gray-600">
              เกณฑ์:
              <template v-if="summariesMap[e.id]?.avgScore != null">
                <template v-if="(summariesMap[e.id]?.responses ?? 0) >= responsesNeeded">
                  <!-- show detailed grade label (90=ดีมาก,75=ดี,60=ผ่าน,else=ต้องปรับปรุง) -->
                  <span :class="gradeClassFromPercent(getPercent(e.id))">
                    {{ gradeLabelFromPercent(getPercent(e.id)) }}
                  </span>
                </template>
                <template v-else>
                  <span class="font-bold text-gray-700">ยังการประเมินไม่ครบ</span>
                </template>
              </template>
              <template v-else>
                <span class="font-bold text-gray-700">ยังไม่มี</span>
              </template>
            </p>
            <p class="text-sm text-gray-500">
              ประเมินแล้ว:
              <span class="font-bold text-gray-700">{{ summariesMap[e.id]?.responses ?? 0 }}/{{ directors.length || 4 }}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from "vue";
import { useRouter } from "vue-router";

// ========================================
// 1. พื้นฐาน & Router
// ========================================
const router = useRouter();

// ========================================
// 2. ข้อมูลผู้ใช้
// ========================================
const user = ref({ id: null, firstname: "", lastname: "" });
const firstname = computed(() => user.value.firstname);
const lastname = computed(() => user.value.lastname);

// ========================================
// 3. ข้อมูลการประเมิน
// ========================================
const evaluations = ref([]);
const summaries = ref([]);
const summariesMap = ref({});
const directors = ref([]);
// threshold (in percent) for passing
// Visible threshold is now used for boolean pass/fail; detailed labels are provided
// using gradeLabelFromPercent which follows: 90=ดีมาก, 75=ดี, 60=ผ่าน, else ต้องปรับปรุง
const thresholdPercent = ref(60);
// max score value (read from /api/evaluation-scores). default 4
const scoresMax = ref(4);

// ========================================
// 4. สถานะการแสดงผล
// ========================================
const errorMsg = ref("");
const isLoading = ref(false);

// ========================================
// 5. Computed - การจัดเรียงข้อมูล
// ========================================
/**
 * จัดเรียงการประเมินตามคะแนนเฉลี่ยจากสูงไปต่ำ
 * ถ้าไม่มีคะแนน จะวางไว้ท้ายสุด
 */
const orderedEvaluations = computed(() => {
  return [...evaluations.value].sort((a, b) => {
    const sa = summariesMap.value[a.id]?.avgScore;
    const sb = summariesMap.value[b.id]?.avgScore;
    if (sa == null && sb == null) return 0;
    if (sa == null) return 1;
    if (sb == null) return -1;
    return Number(sb) - Number(sa);
  });
});

// number of responses required before showing pass/fail
const responsesNeeded = computed(() => (directors.value && directors.value.length ? directors.value.length : 5));

// ========================================
// 6. API FETCH FUNCTIONS
// ========================================

/**
 * ดึงข้อมูลการประเมินทั้งหมด
 * ข้อมูล: ชื่อ, ตำแหน่ง, รูปภาพ ของแต่ละคนที่ถูกประเมิน
 */
async function fetchEvaluations() {
  try {
    const token = localStorage.getItem("token");
    const res = await fetch("/api/evaluation", {
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    });
    if (!res.ok) {
      throw new Error("ไม่สามารถโหลดข้อมูลประเมินได้");
    }
    const data = await res.json();
    evaluations.value = data?.evaluations || [];
  } catch (e) {
    console.error("fetchEvaluations error", e);
    errorMsg.value = "ไม่สามารถโหลดข้อมูลประเมินได้";
  }
}

/**
 * ดึงข้อมูลสรุปการประเมิน
 * ข้อมูล: คะแนนเฉลี่ย, จำนวนคนที่ประเมิน ของแต่ละคน
 */
async function fetchSummary() {
  try {
    const token = localStorage.getItem("token");
    const res = await fetch("/api/evaluation-summary", {
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    });
    if (!res.ok) {
      throw new Error("ไม่สามารถโหลดข้อมูลสรุปได้");
    }
    const data = await res.json();
    summaries.value = data?.summaries || [];
    // เปลี่ยนจาก array เป็น object map เพื่อการค้นหาอย่างรวดเร็ว
    const map = {};
    for (const s of summaries.value) map[s.evaluationId] = s;
    summariesMap.value = map;
  } catch (e) {
    console.error("fetchSummary error", e);
    errorMsg.value = "ไม่สามารถโหลดข้อมูลสรุปได้";
  }
}

async function fetchScores() {
  try {
    const res = await fetch('/api/evaluation-scores');
    if (!res.ok) return;
    const arr = await res.json();
    if (Array.isArray(arr) && arr.length) {
      const values = arr.map(s => Number(s.value || 0)).filter(v => !isNaN(v) && v > 0);
      if (values.length) scoresMax.value = Math.max(...values);
    }
  } catch (e) {
    console.warn('fetchScores for dashboard failed', e);
  }
}

function isPassed(evaluationId) {
  const avg = summariesMap.value[evaluationId]?.avgScore;
  if (avg == null || isNaN(Number(avg))) return false;
  const percent = (Number(avg) / Number(scoresMax.value || 1)) * 100;
  return percent >= Number(thresholdPercent.value);
}

function getPercent(evaluationId) {
  const avg = summariesMap.value[evaluationId]?.avgScore;
  if (avg == null || isNaN(Number(avg))) return null;
  return Math.round((Number(avg) / Number(scoresMax.value || 1)) * 100);
}

function gradeLabelFromPercent(p) {
  if (p === null || p === undefined) return 'ยังไม่มีข้อมูล';
  if (p >= 90) return 'ดีมาก';
  if (p >= 75) return 'ดี';
  if (p >= 60) return 'ผ่าน';
  return 'ต้องปรับปรุง';
}

function gradeClassFromPercent(p) {
  if (p === null || p === undefined) return 'text-gray-700';
  if (p >= 90) return 'font-bold text-green-700';
  if (p >= 75) return 'font-bold text-green-600';
  if (p >= 60) return 'font-bold text-yellow-600';
  return 'font-bold text-red-600';
}

/**
 * ดึงข้อมูลผู้ใช้ปัจจุบัน
 * ถ้าไม่มี token จะไปหน้า login
 */
async function fetchCurrentUser() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch("/api/user", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      router.push("/login");
      return;
    }

    const data = await res.json();
    if (data?.user) user.value = data.user;
  } catch {
    errorMsg.value = "ไม่สามารถโหลดข้อมูลผู้ใช้ได้";
  }
}

// ========================================
// 7. NAVIGATION
// ========================================
/**
 * กลับไปหน้าแรก
 */
function goback() {
  router.push("/");
}

// ========================================
// 8. LIFECYCLE HOOKS
// ========================================
/**
 * เมื่อหน้าเพจโหลด:
 * 1. ตั้งค่า loading = true
 * 2. ดึงข้อมูลผู้ใช้ปัจจุบัน
 * 3. ดึงข้อมูลการประเมิน
 * 4. ดึงข้อมูลสรุป
 * 5. ตั้งค่า loading = false
 */
onMounted(async () => {
  isLoading.value = true;
  await fetchCurrentUser();
  await fetchEvaluations();
  await fetchSummary();
  await fetchScores();
  await fetchDirectors();
  isLoading.value = false;
});

async function fetchDirectors() {
  try {
    const res = await fetch('/api/directors');
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data)) directors.value = data;
  } catch (e) {
    console.warn('fetchDirectors for dashboard failed', e);
  }
}

</script>
