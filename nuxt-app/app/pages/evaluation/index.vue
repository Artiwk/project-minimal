<template>
  <navbar @navbutton="router.push('/dashboard')" />

  <div class="flex">
    <div class="w-1/2 h-screen pl-10 pr-5 pt-10 ">
      <button
        v-if="evaluationList.length === 0"
        type="button"
        @click="showAddConfirmModal = true"
        class="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg"
      >
        เพิ่มข้อมูล
      </button>
      <button
        type="button"
        class="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg ml-4"
        @click="showrequestModal = true"
        :disabled="!canSubmitRequestExpanded"
        :class="!canSubmitRequestExpanded ? 'opacity-50 cursor-not-allowed' : ''"
      >
        ยื่นคำร้องการประเมินใหม่
      </button>

      <ConfirmModal
        v-model="showrequestModal"
        title="ยืนยันการยื่นคำร้องการประเมินใหม่"
        message="คุณต้องการยื่นคำร้องการประเมินใหม่หรือไม่?"
        :error="saveError"
        confirmText="ยืนยัน"
        cancelText="ยกเลิก"
        @confirm="confirmRequest"
      />

      <!-- Modal ประเมินตนเอง -->
      <div class="py-6">
        <div
          v-for="person in people"
          :key="person.id"
          class="bg-white rounded-lg border shadow-lg p-4"
        >
          <div class="flex gap-5 items-center px-4">
            <img
              v-if="person.image"
              :src="person.image"
              class="w-16 h-16 object-cover rounded-full border"
            />
            <div class="flex items-center gap-4">
              <h3 class="text-lg font-bold">
                {{ person.name }} - แผนก{{ person.department }}
              </h3>
              <!-- show read-only badge for self-evaluated items so users know the form is locked -->
                <span v-if="mySelfEvaluations[person.id]" class="px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm">บันทึกแล้ว</span>
            </div>
          </div>

          <form class="px-4 mt-4" @submit.prevent="submitEvaluation(person)">
            <div v-if="topicsLoading" class="text-gray-500">
              กำลังโหลดหัวข้อการประเมิน...
            </div>
            <div v-else-if="topics.length === 0" class="text-gray-500">
              ไม่มีหัวข้อการประเมิน
            </div>
            <div v-else>
              <div v-if="!canEvaluate" class="text-red-600 font-bold mb-4">
                ระบบยังไม่เปิดให้ประเมิน หรือหมดเวลาประเมินแล้ว
              </div>
              <div v-else>
                <div
                  v-for="(topic, tIdx) in topics"
                  :key="topic.id ?? tIdx"
                  class="mb-4"
                >
                  <p class="text-lg font-bold mb-2">
                    {{ `${tIdx + 1}.` }} {{ topic.topic }}
                  </p>
                  <!-- Show indicators (sub-items) if available -->
                  <div
                    v-if="
                      Array.isArray(topic.indicators) && topic.indicators.length
                    "
                    class="mb-2 pl-4 text-sm"
                  >
                    <div
                      v-for="(ind, iidx) in topic.indicators"
                      :key="iidx"
                      class="mb-3"
                    >
                      <div class="flex items-center">
                        <div class="text-lg pr-4 ">
                          <!-- Always show parent indicator label/text so headings like 1.2 appear even when there are children -->
                          <div class="flex items-center gap-3">
                            <span class="font-semibold">{{ `${tIdx + 1}.${iidx + 1}` }}</span>
                            <span class="text-sm text-gray-900">{{ typeof ind === 'object' && ind !== null ? (ind.text || ind.label || JSON.stringify(ind)) : ind }}</span>
                          </div>

                          <!-- show nested sub-indicators if any (when there are children) -->
                          <div
                            v-if="typeof ind === 'object' && Array.isArray(ind.children) && ind.children.length"
                            class="mt-2 pl-4 text-sm text-gray-700 space-y-2"
                          >
                            <div
                              v-for="(child, cidx) in ind.children"
                              :key="cidx"
                              class="mb-3"
                            >
                              <div class="flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                  <span class="font-semibold">{{
                                    `${tIdx + 1}.${iidx + 1}.${cidx + 1}`
                                  }}</span>
                                  <span class="text-sm">{{
                                    typeof child === "object" && child !== null
                                      ? child.text ||
                                        child.label ||
                                        JSON.stringify(child)
                                      : child
                                  }}</span>
                                </div>
                                <!-- show status inline for sub-indicators when the form is read-only -->
                                <div v-if="mySelfEvaluations[person.id]" class="text-sm text-blue-700 flex items-center gap-3 pl-7">
                                  <span>สถานะ: {{ getSelectedScoreLabel(person.id, tIdx, iidx, cidx) || '–' }}</span>
                                </div>
                              </div>

                              <!-- hide score choices once the record is self-evaluated -->
                              <div v-if="!mySelfEvaluations[person.id]" class="flex flex-wrap gap-3 mt-2">
                                <label
                                  v-for="score in scores"
                                  :key="score.value"
                                  class="inline-flex items-center cursor-pointer"
                                >
                                  <input
                                    type="radio"
                                    :name="`score-${person.id}-${tIdx}-${iidx}-${cidx}`"
                                    :value="score.value"
                                    v-model="
                                      responses[person.id].scores[tIdx][iidx][
                                        cidx
                                      ]
                                    "
                                    class="mr-2"
                                    :disabled="isSubmitting || !canEvaluate || mySelfEvaluations[person.id]"
                                  />
                                  <span class="text-sm text-gray-900">{{
                                    score.label
                                  }}</span>
                                </label>
                                <div class="flex items-center gap-4 pr-4">
                                  <span v-if="responses[person.id]?.files?.[tIdx]?.[iidx]?.[cidx] && !mySelfEvaluations[person.id]" class="text-sm text-gray-700 mr-2">{{ responses[person.id].files[tIdx][iidx][cidx].name }}</span>
                                  <label v-if="!mySelfEvaluations[person.id]"
                                    class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow-lg cursor-pointer inline-flex items-center"
                                  >
                                    <input
                                      type="file"
                                      accept="application/pdf"
                                      class="hidden"
                                      @change="
                                        onAttachFile(
                                          person.id,
                                          tIdx,
                                          iidx,
                                          cidx,
                                          $event
                                        )
                                      "
                                    />
                                    แนบหลักฐาน
                                  </label>
                                  <span v-if="!mySelfEvaluations[person.id]" class="text-xs text-gray-500 ml-3"
                                    >(ขนาดไฟล์สูงสุด
                                    {{ MAX_ATTACHMENT_MB }}MB)</span
                                  >
                                </div>
                              </div>
                              <!-- (status moved inline next to sub-indicator heading) -->
                            </div>
                          </div>
                        </div>
                        <!-- only show parent-indicator selected label when indicator has NO children -->
                        <div v-if="mySelfEvaluations[person.id] && !(typeof ind === 'object' && Array.isArray(ind.children) && ind.children.length)" class="mt-2 ml-2 text-sm text-blue-700 flex items-center gap-3">
                          <span>สถานะ: {{ getSelectedScoreLabel(person.id, tIdx, iidx) || '–' }}</span>
                          <span v-if="responses[person.id]?.files?.[tIdx]?.[iidx] && !mySelfEvaluations[person.id]" class="text-sm text-gray-700 mr-2">{{ responses[person.id].files[tIdx][iidx].name }}</span>
                        </div>
                      </div>
                      <div v-if="!(typeof ind === 'object' && Array.isArray(ind.children) && ind.children.length)" class="flex items-start gap-4 w-full flex-wrap">
                        <div v-if="!mySelfEvaluations[person.id]" class="flex flex-wrap gap-3">
                          <label
                            v-for="score in scores"
                            :key="score.value"
                            class="inline-flex items-center cursor-pointer"
                          >
                            <input
                              type="radio"
                              :name="`score-${person.id}-${tIdx}-${iidx}`"
                              :value="score.value"
                              v-model="responses[person.id].scores[tIdx][iidx]"
                              class="mr-2"
                              :disabled="isSubmitting || !canEvaluate || mySelfEvaluations[person.id]"
                            />
                            <span class="text-sm text-gray-900">{{ score.label }}</span>
                          </label>
                        </div>

                        <!-- per-indicator file attach (only when indicator has no children) -->
                        <div class="flex items-center gap-4 pr-4">
                          <span v-if="responses[person.id]?.files?.[tIdx]?.[iidx] && !mySelfEvaluations[person.id]" class="text-sm text-gray-700 mr-2">{{ responses[person.id].files[tIdx][iidx].name }}</span>
                          <label v-if="!mySelfEvaluations[person.id]" class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow-lg cursor-pointer inline-flex items-center">
                            <input type="file" accept="application/pdf" class="hidden" @change="onAttachFile(person.id, tIdx, iidx, $event)" />
                            แนบหลักฐาน
                          </label>
                          <span v-if="!mySelfEvaluations[person.id]" class="text-xs text-gray-500 ml-3">(ขนาดไฟล์สูงสุด {{ MAX_ATTACHMENT_MB }}MB)</span>
                        </div>
                      </div>
                    </div>
                    <!-- topic-level selected label: show only when topic has NO indicators -->
                      <div v-if="mySelfEvaluations[person.id] && !(Array.isArray(topic.indicators) && topic.indicators.length)" class="mt-2 ml-2 text-sm text-blue-700 flex items-center gap-3">
                      <span>สถานะ: {{ getSelectedScoreLabel(person.id, tIdx) || '–' }}</span>
                      <span v-if="!mySelfEvaluations[person.id]" class="text-xs text-gray-500">(ขนาดไฟล์สูงสุด {{ MAX_ATTACHMENT_MB }}MB)</span>
                    </div>
                  </div>
                  <div v-else>
                    <div v-if="!mySelfEvaluations[person.id]"
                      v-for="score in scores"
                      :key="score.value"
                      class="mb-1"
                    >
                      <label class="inline-flex items-center cursor-pointer">
                        <input
                          type="radio"
                          :name="`score-${person.id}-${tIdx}`"
                          :value="score.value"
                          v-model="responses[person.id].scores[tIdx]"
                          class="mr-2"
                          :disabled="isSubmitting || !canEvaluate || mySelfEvaluations[person.id]"
                        />
                        {{ score.label }}
                      </label>
                      <div class="flex items-center gap-4">
                          <span v-if="responses[person.id]?.files?.[tIdx] && !mySelfEvaluations[person.id]" class="text-sm text-gray-700 mr-2">{{ responses[person.id].files[tIdx].name }}</span>
                        <label v-if="!mySelfEvaluations[person.id]" class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow-lg cursor-pointer inline-flex items-center">
                          <input type="file" accept="application/pdf" class="hidden" @change="onAttachFile(person.id, tIdx, $event)" />
                          แนบหลักฐาน
                        </label>
                        <span v-if="!mySelfEvaluations[person.id]" class="text-xs text-gray-500 ml-3">(ขนาดไฟล์สูงสุด {{ MAX_ATTACHMENT_MB }}MB)</span>
                      </div>
                    </div>

                    <!-- when there are children we hide parent scoring (scoring must be on the children) -->
                  </div>
                </div>

                <textarea
                  placeholder="ความคิดเห็น"
                  v-model="responses[person.id].comment"
                        :disabled="isSubmitting || !canEvaluate || mySelfEvaluations[person.id]"
                  class="bg-white p-2 m-3 w-full border border-gray-300 rounded-lg resize-y min-h-[40px] h-10"
                ></textarea>

                <p class="text-red-600">{{ personErrors[person.id] }}</p>

                <div class="flex gap-4 justify-end">
                  <button
                    type="button"
                    @click="showPeopleModal = false"
                    class="bg-red-600 px-4 py-2 text-white text-lg rounded-lg shadow-lg mt-2 disabled:opacity-50"
                  >
                    ลบ
                  </button>

                  <!-- if already self-evaluated, show a "Summary" button instead of Save -->
                  <template v-if="!mySelfEvaluations[person.id]">
                    <button
                      type="submit"
                      :disabled="isSubmitting || !canEvaluate || mySelfEvaluations[person.id]"
                      class="bg-green-600 px-4 py-2 text-white text-lg rounded-lg shadow-lg mt-2 disabled:opacity-50"
                    >
                      {{ isSubmitting ? "กำลังบันทึก..." : "บันทึก" }}
                    </button>
                  </template>
                  <template v-else>
                    <button
                      type="button"
                      @click="exportSummaryToPDF(person.id)"
                      class="bg-blue-600 px-4 py-2 text-white text-lg rounded-lg shadow-lg mt-2"
                    >
                      สรุป
                    </button>
                  </template>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- Confirm modal for adding evaluation (simpler flow) -->
      <ConfirmModal
        v-model="showAddConfirmModal"
        title="เพิ่มข้อมูลการประเมิน"
        :message="`ต้องการเพิ่มรายการประเมินโดยใช้ชื่อของคุณหรือไม่? (จะใช้ชื่อ: ${formData.name || (firstname + ' ' + lastname)})`"
        :error="error"
        confirmText="ยืนยัน"
        cancelText="ยกเลิก"
        @confirm="confirmAddData"
      />

      <!-- Modal ยืนยันลบ -->
      <confirmmodal
        v-model="showDeleteModal"
        title="ยืนยันการลบ"
        message="คุณต้องการลบรายการนี้หรือไม่? ลบแล้วจะไม่สามารถกู้คืนได้"
        :error="deleteError"
        confirmText="ยืนยัน"
        cancelText="ยกเลิก"
        @confirm="confirmDelete"
      />
    </div>

    <!-- Feedback Sidebar Panel (Right side) - Always visible -->
    <div
      class="w-1/2 h-screen border-gray-300 overflow-y-auto pl-5 pr-10 pt-10"
    >
      <div class="mb-6 flex justify-between items-center">
        <h2 class="text-2xl font-bold">ความคิดเห็นจากกรรมการ</h2>
      </div>

      <div v-if="!selectedEvalItem" class="text-center text-gray-500 py-10">
        <p>เลือกรายการประเมินจากด้านซ้ายเพื่อดูความคิดเห็น</p>
      </div>

      <div
        v-else-if="evaluationFeedback.length === 0"
        class="text-center text-gray-500 py-10"
      >
        <p>ยังไม่มีความคิดเห็นจากกรรมการ</p>
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="(feedback, idx) in evaluationFeedback"
          :key="idx"
          class="bg-gray-50 rounded-lg p-4 border border-gray-300"
        >
          <div class="mb-2">
            <p class="font-semibold text-gray-900">ความคิดเห็น</p>
            <p
              class="text-gray-700 mt-2 whitespace-pre-wrap text-sm leading-relaxed"
            >
              {{ feedback.comment || "ไม่มีข้อเสนอแนะ" }}
            </p>
          </div>

          <div class="text-xs text-gray-500 mt-3 pt-3 border-t border-gray-200">
            <p>
              วันที่:
              {{ new Date(feedback.created_at).toLocaleString("th-TH") }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <ConfirmModal
      v-model="showSaveModal"
      title="ยืนยันการบันทึก"
      message="คุณต้องการบันทึกข้อมูลนี้หรือไม่?"
      :error="saveError"
      confirmText="ยืนยัน"
      cancelText="ยกเลิก"
      @confirm="confirmSave"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, reactive } from "vue";
import { useRouter } from "vue-router";
import ConfirmModal from "../../components/confirmmodal.vue";

// ========================================
// 1. พื้นฐาน & Router
// ========================================
const router = useRouter();

// ========================================
// 2. ข้อมูลผู้ใช้
// ========================================
const firstname = ref("");
const lastname = ref("");
// full user profile loaded from /api/user (used as fallback for image & department)
const userProfile = ref(null);

// ========================================
// 3. ข้อมูลการประเมิน (ฝั่งซ้าย)
// ========================================
const evaluationList = ref([]);
const selectedEvalItem = ref(null);
// track which evaluation IDs have been self-evaluated by the current user
// use reactive so adding/removing keys is tracked by Vue templates
const mySelfEvaluations = reactive({});

// ========================================
// 4. ข้อมูลการตอบแบบประเมิน
// ========================================
const people = ref([]);
const topics = ref([]);
const topicsLoading = ref(false);
const scores = ref([]);
const responses = ref({});

// ========================================
// 5. สถานะการแสดงผล & Error
// ========================================
const error = ref("");
const deleteError = ref("");
const saveError = ref("");
const personErrors = ref({});
const isLoading = ref(false);
const isSubmitting = ref(false);
const canEvaluate = ref(true);

// ========================================
// 6. Modal States
// ========================================
const showAddModal = ref(false);
const showAddConfirmModal = ref(false);
const showDeleteModal = ref(false);
const showPeopleModal = ref(false);
const showSaveModal = ref(false);
const showrequestModal = ref(false);
const showFeedbackModal = ref(false);
const showSelfEvalModal = ref(false);

// ========================================
// 7. Form Data & Targets
// ========================================
const imagePreview = ref(null);
const formData = ref({ name: "", department: "" });
const currentEvalItem = ref(null);
const saveTargetId = ref(null);
const deleteTargetId = ref(null);
const selfEvalTargetId = ref(null);

// ========================================
// 8. ข้อมูลกรรมการและสรุป
// ========================================
const directorsCount = ref(0);
const evaluationSummaries = ref([]);

// ========================================
// 9. ข้อมูลความคิดเห็น (ฝั่งขวา)
// ========================================
const evaluationFeedback = ref([]);

// ========================================
// 10. Computed Properties
// ========================================

// Max attachment size used in the UI and client validation (in bytes and MB)
const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8MB default — keep in sync with server MAX_ATTACHMENT_BYTES
const MAX_ATTACHMENT_MB = Math.round(MAX_ATTACHMENT_BYTES / (1024 * 1024));
// ========================================

/**
 * ตรวจสอบว่าสามารถส่งคำร้องการประเมินได้หรือไม่
 * ต้องมีการประเมินครบทั้งหมด และจำนวนการประเมินจากกรรมการ >= จำนวนกรรมการ
 */
const canSubmitRequest = computed(() => {
  if (!evaluationList.value || evaluationList.value.length === 0) return false;
  if (!directorsCount.value || directorsCount.value === 0) return false;

  const map = {};
  for (const s of evaluationSummaries.value || []) map[s.evaluationId] = s;

  return evaluationList.value.every((it) => {
    const s = map[it.id];
    return s && Number(s.responses) >= Number(directorsCount.value);
  });
});

// allow submitting a request if the user has at least one saved self-evaluation
// this ensures the top "ยื่นคำร้องการประเมินใหม่" button becomes usable
// once the user has saved a self-evaluation form
const hasSavedSelfEvaluation = computed(() => {
  try {
    return Object.values(mySelfEvaluations).some((v) => !!v);
  } catch (_) {
    return false;
  }
});

// expanded condition: either all evaluations meet the original criteria
// OR the user has at least one saved self-evaluation
const canSubmitRequestExpanded = computed(() => {
  return canSubmitRequest.value || hasSavedSelfEvaluation.value;
});

// ========================================
// HELPER FUNCTIONS
// ========================================

function initResponseFor(personId) {
  if (!responses.value[personId]) {
    responses.value[personId] = { scores: {}, comment: "" };
  }

  // Ensure structure per topic/indicator is present
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx] || {};
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];

    // if topic has indicators, ensure an array slot
    if (indicators.length > 0) {
      if (!Array.isArray(responses.value[personId].scores[tIdx])) {
        responses.value[personId].scores[tIdx] = new Array(
          indicators.length
        ).fill(null);
      } else if (
        responses.value[personId].scores[tIdx].length < indicators.length
      ) {
        const cur = responses.value[personId].scores[tIdx];
        while (cur.length < indicators.length) cur.push(null);
      }

      // if an indicator has children, ensure nested arrays for child scores
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          if (!Array.isArray(responses.value[personId].scores[tIdx][i])) {
            responses.value[personId].scores[tIdx][i] = new Array(
              children.length
            ).fill(null);
          } else if (
            responses.value[personId].scores[tIdx][i].length < children.length
          ) {
            const curc = responses.value[personId].scores[tIdx][i];
            while (curc.length < children.length) curc.push(null);
          }
        } else {
          // no children => ensure scalar slot (null), not array
          if (Array.isArray(responses.value[personId].scores[tIdx][i])) {
            responses.value[personId].scores[tIdx][i] = null;
          } else if (responses.value[personId].scores[tIdx][i] === undefined) {
            responses.value[personId].scores[tIdx][i] = null;
          }
        }
      }
    } else {
      // topic level scoring -> scalar
      if (Array.isArray(responses.value[personId].scores[tIdx])) {
        // replace array with scalar null
        responses.value[personId].scores[tIdx] = null;
      } else if (responses.value[personId].scores[tIdx] === undefined) {
        responses.value[personId].scores[tIdx] = null;
      }
    }
    // ensure files structure present (parallel to scores)
    if (!responses.value[personId].files) responses.value[personId].files = {};
    if (indicators.length > 0) {
      if (!Array.isArray(responses.value[personId].files[tIdx])) {
        responses.value[personId].files[tIdx] = new Array(
          indicators.length
        ).fill(null);
      } else if (
        responses.value[personId].files[tIdx].length < indicators.length
      ) {
        const curf = responses.value[personId].files[tIdx];
        while (curf.length < indicators.length) curf.push(null);
      }

      // setup file slots for nested children
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          if (!Array.isArray(responses.value[personId].files[tIdx][i])) {
            responses.value[personId].files[tIdx][i] = new Array(
              children.length
            ).fill(null);
          } else if (
            responses.value[personId].files[tIdx][i].length < children.length
          ) {
            const curc = responses.value[personId].files[tIdx][i];
            while (curc.length < children.length) curc.push(null);
          }
        } else {
          if (Array.isArray(responses.value[personId].files[tIdx][i])) {
            responses.value[personId].files[tIdx][i] = null;
          } else if (responses.value[personId].files[tIdx][i] === undefined) {
            responses.value[personId].files[tIdx][i] = null;
          }
        }
      }
    } else {
      if (responses.value[personId].files[tIdx] === undefined) {
        responses.value[personId].files[tIdx] = null;
      }
    }
  }
}

function onAttachFile(personId, tIdx, iidxOrEvent, cidxOrEvent, eOpt) {
  // call shapes:
  // - topic-level: onAttachFile(personId, tIdx, event)
  // - indicator-level: onAttachFile(personId, tIdx, iidx, event)
  // - child-level: onAttachFile(personId, tIdx, iidx, cidx, event)
  let iidx = undefined;
  let cidx = undefined;
  let event = undefined;

  // prefer numeric checks so (iidx,event) vs (event) shape is unambiguous
  if (typeof iidxOrEvent === 'number' && typeof cidxOrEvent === 'number' && eOpt) {
    // 5-arg call: personId,tIdx,iidx,cidx,event
    iidx = iidxOrEvent;
    cidx = cidxOrEvent;
    event = eOpt;
  } else if (typeof iidxOrEvent === 'number' && (cidxOrEvent && cidxOrEvent.target)) {
    // 4-arg call: personId,tIdx,iidx,event
    iidx = iidxOrEvent;
    event = cidxOrEvent;
  } else if (iidxOrEvent && iidxOrEvent.target) {
    // 3-arg call: personId,tIdx,event
    event = iidxOrEvent;
  } else if (typeof iidxOrEvent === 'number' && typeof cidxOrEvent === 'number') {
    // fallback (rare): personId,tIdx,iidx,cidx (no event) - treat as child-level without event
    iidx = iidxOrEvent; cidx = cidxOrEvent; event = undefined;
  } else if (typeof iidxOrEvent === 'number') {
    // fallback: personId,tIdx,iidx
    iidx = iidxOrEvent; event = undefined;
  } else {
    // otherwise treat as topic-level with event in iidxOrEvent
    event = iidxOrEvent;
  }

  const file = event?.target?.files?.[0];
  if (!file) return;
  // only accept pdf
  if (file.type !== "application/pdf") {
    alert("กรุณาแนบไฟล์ PDF เท่านั้น");
    return;
  }

  if (!responses.value[personId].files) responses.value[personId].files = {};

  // topic-level attach (no iidx)
  if (iidx === undefined || iidx === null) {
    responses.value[personId].files[tIdx] = file;
    return;
  }

  // ensure array for indicator-level slots
  if (!Array.isArray(responses.value[personId].files[tIdx])) responses.value[personId].files[tIdx] = [];

  // child-level
  if (typeof cidx === 'number') {
    if (!Array.isArray(responses.value[personId].files[tIdx][iidx])) responses.value[personId].files[tIdx][iidx] = [];
    responses.value[personId].files[tIdx][iidx][cidx] = file;
    return;
  }

  // indicator-level
  responses.value[personId].files[tIdx][iidx] = file;
}

function onRemoveFile(personId, tIdx, iidx, cidx) {
  if (!responses.value[personId] || !responses.value[personId].files) return;

  // topic-level
  if (iidx === undefined || iidx === null) {
    responses.value[personId].files[tIdx] = null;
    return;
  }

  // child-level remove
  if (typeof cidx === 'number') {
    if (Array.isArray(responses.value[personId].files[tIdx]) && Array.isArray(responses.value[personId].files[tIdx][iidx])) {
      responses.value[personId].files[tIdx][iidx][cidx] = null;
    }
    return;
  }

  // indicator-level
  if (Array.isArray(responses.value[personId].files[tIdx])) {
    responses.value[personId].files[tIdx][iidx] = null;
  } else {
    responses.value[personId].files[tIdx] = null;
  }
}

function readFileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result || "";
      const idx = dataUrl.indexOf(",");
      resolve(idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

// helper to get the label for a chosen score value for display
function getSelectedScoreLabel(personId, tIdx, iidx, cidx) {
  try {
    const resp = responses.value[personId];
    if (!resp) return "";

    let raw;
    if (typeof cidx === "number") {
      raw = resp.scores?.[tIdx]?.[iidx]?.[cidx];
    } else if (typeof iidx === "number") {
      raw = resp.scores?.[tIdx]?.[iidx];
    } else {
      raw = resp.scores?.[tIdx];
    }

    if (raw === undefined || raw === null || raw === "") return "";

    const s = scores.value.find((x) => Number(x.value) === Number(raw));
    return s ? s.label : String(raw);
  } catch (e) {
    return "";
  }
}

// ========================================
// MODAL FUNCTIONS - เปิด/ปิด Modal
// ========================================

function openAddModal() {
  // preserve backward-compatible function but open the simpler confirm flow
  showAddModal.value = true;
  // prefill preview/department from profile when available
  if (!formData.value.department && userProfile.value?.department) {
    formData.value.department = userProfile.value.department;
  }
  if (!imagePreview.value && userProfile.value?.image) {
    imagePreview.value = userProfile.value.image;
  }
  showAddConfirmModal.value = true;
}

function closeAddModal() {
  showAddModal.value = false;
  showAddConfirmModal.value = false;
  error.value = "";
  imagePreview.value = null;
  formData.value.department = "";
}

function openDeleteModal(id) {
  deleteTargetId.value = id;
  deleteError.value = "";
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  showDeleteModal.value = false;
  deleteTargetId.value = null;
  deleteError.value = "";
}

async function openPeopleModal() {
  showPeopleModal.value = true;
  isLoading.value = true;
  await fetchTopics();
  await fetchAllEvaluations();
  await fetchScores();
  isLoading.value = false;
}

function openSelfEvalModal(item) {
  // allow opening the self-evaluation view even if already submitted
  // so the user can see submitted answers (form will be disabled via mySelfEvaluations flag)
  selfEvalTargetId.value = item.id;
  initResponseFor(item.id);
  showSelfEvalModal.value = true;
}

function closeSelfEvalModal() {
  showSelfEvalModal.value = false;
  selfEvalTargetId.value = null;
}

async function openFeedbackModal(item) {
  selectedEvalItem.value = item;
  evaluationFeedback.value = [];
  showFeedbackModal.value = true;

  try {
    const res = await fetch(`/api/evaluation-feedback?evalId=${item.id}`);
    if (res.ok) {
      const data = await res.json();
      evaluationFeedback.value = data || [];
    }
  } catch (e) {
    console.error("Error fetching feedback:", e);
  }
}

async function selectEvalItem(item) {
  if (!item) {
    selectedEvalItem.value = null;
    evaluationFeedback.value = [];
    return;
  }

  selectedEvalItem.value = item;
  evaluationFeedback.value = [];

  try {
    const res = await fetch(`/api/evaluation-feedback?evalId=${item.id}`);
    if (res.ok) {
      const data = await res.json();
      evaluationFeedback.value = data || [];
    }
  } catch (e) {
    console.error("Error fetching feedback:", e);
  }
}

// Navigate to the dashboard summary view for a specific evaluation
function goToSummary(evaluationId) {
  if (!evaluationId) return;
  router.push({ path: "/dashboard", query: { evalId: evaluationId } });
}

// Export a simple summary view to PDF (opens printable window - the user can choose "Save as PDF")
async function exportSummaryToPDF(evaluationId) {
  if (!evaluationId || !process.client) return;

  // fetch all summaries then locate the one we want
  try {
    const res = await fetch(`/api/evaluation-summary`);
    if (!res.ok) {
      alert('ไม่สามารถดึงสรุปได้');
      return;
    }
    const data = await res.json();
    const summaries = Array.isArray(data?.summaries) ? data.summaries : [];
    const s = summaries.find((x) => String(x.evaluationId) === String(evaluationId));
    if (!s) {
      alert('ไม่พบสรุปสำหรับรายการนี้');
      return;
    }

    // Simple printable HTML (styled to match requested layout)
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    // try getting the max possible score from /api/evaluation-scores so we can calculate percent
    let maxScore = 4;
    try {
      const scoreRes = await fetch('/api/evaluation-scores');
      if (scoreRes.ok) {
        const scoreArr = await scoreRes.json();
        if (Array.isArray(scoreArr) && scoreArr.length) {
          const vals = scoreArr.map(s => Number(s.value || 0)).filter(n => !isNaN(n));
          if (vals.length) maxScore = Math.max(...vals);
        }
      }
    } catch (_) {}

    const percent = s.avgScore != null && !isNaN(Number(s.avgScore)) ? Math.round((Number(s.avgScore) / (maxScore || 1)) * 100) : null;
    const gradeLabel = (p) => {
      if (p === null) return 'ยังไม่มีข้อมูล';
      if (p >= 90) return 'ดีมาก';
      if (p >= 75) return 'ดี';
      if (p >= 60) return 'ผ่าน';
      return 'ต้องปรับปรุง';
    };

    const html = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>สรุปการประเมิน - ${s.name}</title>
          <meta name="viewport" content="width=device-width,initial-scale=1" />
          <style>
            :root{--accent:#0ea5a8;--muted:#6b7280;--bg:#ffffff}
            html,body{height:100%;margin:0}
            body{font-family: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; background: linear-gradient(180deg,#f8fafc 0%, #ffffff 100%); color:#0f172a; -webkit-font-smoothing:antialiased;}
            .wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:48px}
            .card{width:420px;background:var(--bg);border-radius:12px;box-shadow:0 14px 30px rgba(2,6,23,0.12);padding:36px;border:2px solid #0f172a;display:flex;flex-direction:column;align-items:center;}
            .kicker{font-size:16px;color:var(--muted);letter-spacing:1px;margin-bottom:8px}
            .title{font-size:18px;margin:0;font-weight:700;color:#0f172a}
            .subtitle{font-size:14px;color:var(--muted);margin-top:6px}
            .name{font-size:20px;margin-top:18px;font-weight:600;color:#0f172a}
            .meta{font-size:13px;color:var(--muted);margin-top:6px}
            .scoreBox{margin-top:18px;width:100%;display:flex;align-items:center;justify-content:center}
            .scoreBadge{background:linear-gradient(135deg,var(--accent),#06b6d4);color:white;padding:18px 22px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(14,165,168,0.18)}
            .scoreVal{font-size:28px;font-weight:800;letter-spacing:0.6px}
            .scorePct{font-size:12px;margin-top:4px;color:rgba(255,255,255,0.9)}
            .footer{margin-top:18px;font-size:12px;color:var(--muted)}

            /* print-friendly adjustments */
            @media print{ body{background:white} .wrap{padding:0} .card{box-shadow:none;border:none;width:260mm;height:180mm;border-radius:0;padding:48px} }
          </style>
        </head>
        <body>
          <div class="wrap">
            <div class="card" role="document">
              <div class="kicker">หัวข้อ</div>
              <div class="title">การประเมิน</div>
              <div class="subtitle">สรุปผลการประเมิน</div>

              <div class="name">${s.name || '-'}</div>

              <div class="scoreBox">
                <div class="scoreBadge">
                  <div class="scoreVal">${s.avgScore != null ? s.avgScore : 'ยังไม่มี'}</div>
                  <div class="scorePct">${percent != null ? percent + '% (' + gradeLabel(percent) + ')' : 'ยังไม่มีข้อมูล'}</div>
                </div>
              </div>

              <div class="meta">แผนก: ${s.department || '-'}</div>
              <div class="meta">จำนวนคนประเมิน: ${s.responses ?? 0}</div>

              <div class="footer">วันที่: ${dateStr}</div>
            </div>
          </div>
        </body>
      </html>
    `;

    const w = window.open('', '_blank');
    if (!w) {
      alert('โปรดอนุญาตการเปิดหน้าต่างใหม่ในเบราว์เซอร์ของคุณ');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    // Give the page a moment to paint then call print
    setTimeout(() => {
      try { w.focus(); w.print(); } catch (e) { console.error('print failed', e); }
    }, 300);
  } catch (e) {
    console.error('exportSummaryToPDF error', e);
    alert('เกิดข้อผิดพลาดขณะเตรียมไฟล์สรุป');
  }
}

// ========================================
// ADD EVALUATION FUNCTIONS - เพิ่มข้อมูลการประเมิน
// ========================================

function onFileChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    imagePreview.value = ev.target.result;
  };
  reader.readAsDataURL(file);
}

async function confirmAddData() {
  if (!formData.value.name) {
    error.value = "กรุณากรอกชื่อ";
    return;
  }

  // image is optional in the simplified flow; if none provided send empty string

  try {
    const token = localStorage.getItem("token");
    const res = await fetch("http://localhost:3000/api/evaluation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      // use userProfile fallbacks when user didn't upload an image or department
      body: JSON.stringify({
        name: formData.value.name,
        department: formData.value.department || userProfile.value?.department || "",
        image: imagePreview.value || userProfile.value?.image || "",
      }),
    });

    const data = await res.json();

    if (res.status === 401) {
      // token หมดอายุ หรือไม่ถูกต้อง
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      router.push("/login");
      return;
    }

    if (res.ok) {
      evaluationList.value.push({
        id: data.id || Date.now(),
        name: formData.value.name,
        department: formData.value.department || userProfile.value?.department || "",
        image: imagePreview.value || userProfile.value?.image || "",
      });

      closeAddModal();
    } else {
      error.value = data.error || data.message || "เกิดข้อผิดพลาด";
      console.error("Failed to save evaluation:", data);
    }
  } catch (err) {
    console.error(err);
    error.value = "เกิดข้อผิดพลาดในการเชื่อมต่อ";
  }
}

// ========================================
// DELETE EVALUATION FUNCTIONS - ลบการประเมิน
// ========================================

async function confirmDelete() {
  if (!deleteTargetId.value) return;

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(
      `http://localhost:3000/api/evaluation/${deleteTargetId.value}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await res.json().catch(() => ({}));

    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      router.push("/login");
      return;
    }

    if (res.ok) {
      evaluationList.value = evaluationList.value.filter(
        (item) => item.id !== deleteTargetId.value
      );
      closeDeleteModal();
    } else {
      deleteError.value = data.error || data.message || "เกิดข้อผิดพลาด";
      console.error("Failed to delete evaluation:", data);
    }
  } catch (err) {
    console.error(err);
    deleteError.value = "เกิดข้อผิดพลาดในการลบ";
  }
}

// ========================================
// EVALUATION RESPONSE FUNCTIONS - ประเมินอื่น
// ========================================

async function submitEvaluation(person) {
  if (isSubmitting.value) return;

  initResponseFor(person.id);

  const personResponses = responses.value[person.id] || { scores: {} };
  // check for missing scores per topic or per-indicator
  let missingScores = false;
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx];
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    const slot = personResponses.scores?.[tIdx];

    if (indicators.length > 0) {
      // must have a score for every indicator or every nested child
      if (!Array.isArray(slot)) {
        missingScores = true;
        break;
      }
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          // slot[i] should be array of child scores
          if (!Array.isArray(slot[i])) {
            missingScores = true;
            break;
          }
          for (let j = 0; j < children.length; j++) {
            const v = slot[i][j];
            if (v === undefined || v === null || v === "" || Number(v) === 0) {
              missingScores = true;
              break;
            }
          }
          if (missingScores) break;
        } else {
          const v = slot[i];
          if (v === undefined || v === null || v === "" || Number(v) === 0) {
            missingScores = true;
            break;
          }
        }
      }
      if (missingScores) break;
    } else {
      const v = slot;
      if (v === undefined || v === null || v === "" || Number(v) === 0) {
        missingScores = true;
        break;
      }
    }
  }

  personErrors.value[person.id] = "";

  if (missingScores) {
    personErrors.value[person.id] = "กรุณาเลือกคะแนนทุกหัวข้อก่อนบันทึก";
    return;
  }

  const commentText = (responses.value[person.id].comment || "")
    .toString()
    .trim();
  if (commentText === "") {
    personErrors.value[person.id] = "กรุณากรอกความคิดเห็นก่อนบันทึก";
    return;
  }

  // ensure attachments present for all indicators (including nested children)
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx];
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    if (indicators.length > 0) {
      const fileslot = responses.value[person.id].files?.[tIdx];
      if (!Array.isArray(fileslot)) {
        personErrors.value[person.id] =
          "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
        return;
      }
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          // expect fileslot[i] to be array of child files
          const parentSlot = fileslot[i];
          if (!Array.isArray(parentSlot)) {
            personErrors.value[person.id] =
              "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
            return;
          }
          for (let j = 0; j < children.length; j++) {
            const f = parentSlot[j];
            if (!f || f.type !== "application/pdf") {
              personErrors.value[person.id] =
                "กรุณาแนบไฟล์ PDF สำหรับตัวชี้วัดทุกตัว (รวมตัวชี้วัดย่อย)";
              return;
            }
          }
        } else {
          const f = fileslot[i];
          if (!f || f.type !== "application/pdf") {
            personErrors.value[person.id] =
              "กรุณาแนบไฟล์ PDF สำหรับตัวชี้วัดทุกตัว";
            return;
          }
        }
      }
    }
  }

  saveTargetId.value = person.id;
  saveError.value = "";
  showSaveModal.value = true;
}

async function confirmSave() {
  if (!saveTargetId.value) return;
  const personId = saveTargetId.value;
  const personResponses = responses.value[personId] || { scores: {} };
  // check for missing scores per topic or per-indicator
  let missingScores = false;
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx];
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    const slot = personResponses.scores?.[tIdx];

    if (indicators.length > 0) {
      if (!Array.isArray(slot)) {
        missingScores = true;
        break;
      }
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          // expect slot[i] array
          if (!Array.isArray(slot[i])) {
            missingScores = true;
            break;
          }
          for (let j = 0; j < children.length; j++) {
            const v = slot[i][j];
            if (v === undefined || v === null || v === "" || Number(v) === 0) {
              missingScores = true;
              break;
            }
          }
          if (missingScores) break;
        } else {
          const v = slot[i];
          if (v === undefined || v === null || v === "" || Number(v) === 0) {
            missingScores = true;
            break;
          }
        }
      }
      if (missingScores) break;
    } else {
      const v = slot;
      if (v === undefined || v === null || v === "" || Number(v) === 0) {
        missingScores = true;
        break;
      }
    }
  }
  if (missingScores) {
    saveError.value = "กรุณาเลือกคะแนนทุกหัวข้อก่อนบันทึก";
    return;
  }

  // validate indicator attachments: require a PDF for every indicator when topics have indicators
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx];
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    if (indicators.length > 0) {
      const fileslot = responses.value[personId].files?.[tIdx];
      if (!Array.isArray(fileslot)) {
        saveError.value = "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
        return;
      }
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          const parentSlot = fileslot[i];
          if (!Array.isArray(parentSlot)) {
            saveError.value = "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
            return;
          }
          for (let j = 0; j < children.length; j++) {
            const f = parentSlot[j];
            if (!f) {
              saveError.value = "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
              return;
            }
            if (f.type !== "application/pdf") {
              saveError.value = "ไฟล์แนบต้องเป็น PDF เท่านั้น";
              return;
            }
          }
        } else {
          const f = fileslot[i];
          if (!f) {
            saveError.value = "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
            return;
          }
          if (f.type !== "application/pdf") {
            saveError.value = "ไฟล์แนบต้องเป็น PDF เท่านั้น";
            return;
          }
        }
      }
    }
  }

  const commentText = (responses.value[personId].comment || "")
    .toString()
    .trim();
  if (commentText === "") {
    saveError.value = "กรุณากรอกความคิดเห็นก่อนบันทึก";
    return;
  }

  isSubmitting.value = true;
  saveError.value = "";

  try {
    const answers = [];
    for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
      const topic = topics.value[tIdx];
      const indicators = Array.isArray(topic.indicators)
        ? topic.indicators
        : [];
      const slot = responses.value[personId].scores[tIdx];

      if (indicators.length > 0 && Array.isArray(slot)) {
        for (let i = 0; i < indicators.length; i++) {
          const ind = indicators[i];
          const children = Array.isArray(ind && ind.children)
            ? ind.children
            : [];
          if (children.length > 0) {
            // push an answer per child
            const parentSlot = slot[i] || [];
            for (let j = 0; j < children.length; j++) {
              const child = children[j];
              answers.push({
                topic_id: topic.id || null,
                topic: topic.topic || "",
                indicator_index: `${i}.${j}`,
                indicator_text:
                  typeof child === "object" && child !== null
                    ? child.text || child.label
                    : child,
                score: Number(parentSlot[j] || 0),
              });
            }
          } else {
            answers.push({
              topic_id: topic.id || null,
              topic: topic.topic || "",
              indicator_index: i,
              indicator_text:
                typeof ind === "object" && ind !== null
                  ? ind.text || ind.label
                  : ind,
              score: Number(slot[i] || 0),
            });
          }
        }
      } else {
        answers.push({
          topic_id: topic.id || null,
          topic: topic.topic || "",
          score: Number(slot || 0),
        });
      }
    }

    const body = {
      evaluationId: personId,
      answers,
      comment: responses.value[personId].comment || "",
    };

    // prepare files array (base64) for attachments per indicator
    const filesToUpload = [];
    for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
      const topic = topics.value[tIdx];
      const indicators = Array.isArray(topic.indicators)
        ? topic.indicators
        : [];
      if (indicators.length > 0) {
        const fileslot = responses.value[personId].files?.[tIdx] || [];
        for (let i = 0; i < indicators.length; i++) {
          const ind = indicators[i];
          const children = Array.isArray(ind && ind.children)
            ? ind.children
            : [];
          if (children.length > 0) {
            const parentSlot = fileslot[i] || [];
            for (let j = 0; j < children.length; j++) {
              const f = parentSlot[j];
              if (f) {
                const base64 = await readFileToBase64(f);
                filesToUpload.push({
                  filename: f.name,
                  mime: f.type,
                  size: f.size,
                  content: base64,
                  topic_id: topic.id || null,
                  indicator_index: `${i}.${j}`,
                });
              }
            }
          } else {
            const f = fileslot[i];
            if (f) {
              const base64 = await readFileToBase64(f);
              filesToUpload.push({
                filename: f.name,
                mime: f.type,
                size: f.size,
                content: base64,
                topic_id: topic.id || null,
                indicator_index: i,
              });
            }
          }
        }
      }
    }

    if (filesToUpload.length) body.files = filesToUpload;

    const token = localStorage.getItem("token");
    const res = await fetch("/api/evaluation-response", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      saveError.value = data?.error || "ไม่สามารถบันทึกผลการประเมินได้";
      return;
    }

    personErrors.value[personId] = "";
    people.value = people.value.filter((p) => p.id !== personId);
    delete responses.value[personId];
    showSaveModal.value = false;
    saveTargetId.value = null;
  } catch (e) {
    console.error("confirmSave error", e);
    saveError.value = "เกิดข้อผิดพลาดขณะบันทึก";
  } finally {
    isSubmitting.value = false;
  }
}

// ========================================
// SELF-EVALUATION FUNCTIONS - ประเมินตนเอง
// ========================================

async function submitSelfEvaluation() {
  if (!selfEvalTargetId.value || isSubmitting.value) return;

  const personId = selfEvalTargetId.value;
  const personResponses = responses.value[personId] || { scores: {} };
  // Check per-topic / per-indicator completeness
  let missingScores = false;
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx];
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    const slot = personResponses.scores?.[tIdx];

    if (indicators.length > 0) {
      if (!Array.isArray(slot)) {
        missingScores = true;
        break;
      }
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          if (!Array.isArray(slot[i])) {
            missingScores = true;
            break;
          }
          for (let j = 0; j < children.length; j++) {
            const v = slot[i][j];
            if (v === undefined || v === null || v === "" || Number(v) === 0) {
              missingScores = true;
              break;
            }
          }
          if (missingScores) break;
        } else {
          const v = slot[i];
          if (v === undefined || v === null || v === "" || Number(v) === 0) {
            missingScores = true;
            break;
          }
        }
      }
      if (missingScores) break;
    } else {
      const v = slot;
      if (v === undefined || v === null || v === "" || Number(v) === 0) {
        missingScores = true;
        break;
      }
    }
  }

  personErrors.value[personId] = "";

  if (missingScores) {
    personErrors.value[personId] = "กรุณาเลือกคะแนนทุกหัวข้อก่อนบันทึก";
    return;
  }

  const commentText = (responses.value[personId].comment || "")
    .toString()
    .trim();
  if (commentText === "") {
    personErrors.value[personId] = "กรุณากรอกความคิดเห็นก่อนบันทึก";
    return;
  }

  isSubmitting.value = true;

  try {
    const answers = [];
    for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
      const topic = topics.value[tIdx];
      const indicators = Array.isArray(topic.indicators)
        ? topic.indicators
        : [];
      const slot = responses.value[personId].scores[tIdx];

      if (indicators.length > 0 && Array.isArray(slot)) {
        for (let i = 0; i < indicators.length; i++) {
          const ind = indicators[i];
          const children = Array.isArray(ind && ind.children)
            ? ind.children
            : [];
          if (children.length > 0) {
            const parentSlot = slot[i] || [];
            for (let j = 0; j < children.length; j++) {
              const child = children[j];
              answers.push({
                topic_id: topic.id || null,
                topic: topic.topic || "",
                indicator_index: `${i}.${j}`,
                indicator_text:
                  typeof child === "object" && child !== null
                    ? child.text || child.label
                    : child,
                score: Number(parentSlot[j] || 0),
              });
            }
          } else {
            answers.push({
              topic_id: topic.id || null,
              topic: topic.topic || "",
              indicator_index: i,
              indicator_text:
                typeof ind === "object" && ind !== null
                  ? ind.text || ind.label
                  : ind,
              score: Number(slot[i] || 0),
            });
          }
        }
      } else {
        answers.push({
          topic_id: topic.id || null,
          topic: topic.topic || "",
          score: Number(slot || 0),
        });
      }
    }

    const body = {
      evaluationId: personId,
      answers,
      comment: responses.value[personId].comment || "",
    };

    // Validate and prepare attachments for indicators
    for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
      const topic = topics.value[tIdx];
      const indicators = Array.isArray(topic.indicators)
        ? topic.indicators
        : [];
      if (indicators.length > 0) {
        const fileslot = responses.value[personId].files?.[tIdx];
        if (!Array.isArray(fileslot)) {
          personErrors.value[personId] =
            "กรุณาแนบไฟล์หลักฐานสำหรับทุกตัวชี้วัด (PDF)";
          isSubmitting.value = false;
          return;
        }
      }
    }

    const filesToUpload = [];
    for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
      const topic = topics.value[tIdx];
      const indicators = Array.isArray(topic.indicators)
        ? topic.indicators
        : [];
      if (indicators.length > 0) {
        const fileslot = responses.value[personId].files?.[tIdx] || [];
        for (let i = 0; i < indicators.length; i++) {
          const ind = indicators[i];
          const children = Array.isArray(ind && ind.children)
            ? ind.children
            : [];
          if (children.length > 0) {
            const parentSlot = fileslot[i] || [];
            for (let j = 0; j < children.length; j++) {
              const f = parentSlot[j];
              if (!f || !f.type || f.type !== "application/pdf") {
                personErrors.value[personId] =
                  "กรุณาแนบไฟล์ PDF สำหรับตัวชี้วัดทุกตัว";
                isSubmitting.value = false;
                return;
              }
              const base64 = await readFileToBase64(f);
              filesToUpload.push({
                filename: f.name,
                mime: f.type,
                size: f.size,
                content: base64,
                topic_id: topic.id || null,
                indicator_index: `${i}.${j}`,
              });
            }
          } else {
            const f = fileslot[i];
            if (!f || !f.type || f.type !== "application/pdf") {
              personErrors.value[personId] =
                "กรุณาแนบไฟล์ PDF สำหรับตัวชี้วัดทุกตัว";
              isSubmitting.value = false;
              return;
            }
            const base64 = await readFileToBase64(f);
            filesToUpload.push({
              filename: f.name,
              mime: f.type,
              size: f.size,
              content: base64,
              topic_id: topic.id || null,
              indicator_index: i,
            });
          }
        }
      }
    }

    if (filesToUpload.length) body.files = filesToUpload;

    const token = localStorage.getItem("token");
    const res = await fetch("/api/evaluation-response", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      personErrors.value[personId] =
        data?.error || "ไม่สามารถบันทึกผลการประเมินได้";
      return;
    }

    // Success: mark as self-evaluated and keep the submitted data visible in the form
    mySelfEvaluations[personId] = true;
    // Ensure person's entry still exists in the list so the submitted form remains visible.
    const exists = people.value.find((p) => Number(p.id) === Number(personId));
    if (!exists) {
      const fromEvalList = evaluationList.value.find((e) => Number(e.id) === Number(personId));
      if (fromEvalList) {
        people.value.push(fromEvalList);
      } else {
        // if we don't have richer data, add a minimal placeholder entry so template can render
        people.value.push({ id: personId, name: "(ข้อมูลผู้ใช้งาน)", department: "" });
      }
      initResponseFor(personId);
    }
    personErrors.value[personId] = "";
    // keep responses.value[personId] intact so the form shows the submitted values
    // do NOT close the self-eval modal so the user can see their answers (now read-only)
    fetchEvaluationSummaries(); // refresh summaries
  } catch (e) {
    console.error("submitSelfEvaluation error", e);
    personErrors.value[personId] = "เกิดข้อผิดพลาดขณะบันทึก";
  } finally {
    isSubmitting.value = false;
  }
}

async function fetchMySelfEvaluations() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return;

    for (const evalItem of evaluationList.value) {
      // initialise keys so the template can read them reactively
      mySelfEvaluations[evalItem.id] = false;
    }

    const res = await fetch("/api/evaluation-responses/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return;

    const data = await res.json();
    const evaluated = data?.evaluated || [];

    for (const id of evaluated) {
      mySelfEvaluations[id] = true;

      // ensure response structure exists for this evaluation id
      initResponseFor(id);

      // try to fetch the saved answers so we can show selected labels after refresh
      try {
        // ensure topics are loaded so we can map answers into positions
        if (!topics.value || topics.value.length === 0) {
          await fetchTopics();
        }

        const evalRes = await fetch(`/api/evaluation-response?evaluationId=${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!evalRes.ok) continue;
        const data = await evalRes.json();
        // answers is expected to be an array saved previously
        const answers = Array.isArray(data.answers) ? data.answers : [];

        // fill comment
        if (!responses.value[id]) initResponseFor(id);
        responses.value[id].comment = data.comment || responses.value[id].comment || "";

        // map answers back into responses.value[id].scores
        for (const a of answers) {
          // find topic index: prefer topic_id match, fallback to matching topic text if available
          let tIdx = -1;
          if (a.topic_id !== undefined && a.topic_id !== null) {
            tIdx = topics.value.findIndex((t) => Number(t.id) === Number(a.topic_id));
          }
          if (tIdx === -1 && a.topic) {
            tIdx = topics.value.findIndex((t) => t.topic === a.topic);
          }
          if (tIdx === -1) continue; // can't map

          // indicator_index may be undefined (topic-level score), a number (indicator index), or 'i.j' for child
          if (a.indicator_index === undefined || a.indicator_index === null) {
            // topic-level
            responses.value[id].scores[tIdx] = Number(a.score || 0);
          } else {
            const idx = String(a.indicator_index);
            if (idx.includes('.')) {
              const [si, sj] = idx.split('.').map((x) => Number(x));
              if (!Array.isArray(responses.value[id].scores[tIdx])) responses.value[id].scores[tIdx] = [];
              if (!Array.isArray(responses.value[id].scores[tIdx][si])) responses.value[id].scores[tIdx][si] = [];
              responses.value[id].scores[tIdx][si][sj] = Number(a.score || 0);
            } else {
              const si = Number(idx);
              if (!Array.isArray(responses.value[id].scores[tIdx])) responses.value[id].scores[tIdx] = [];
              responses.value[id].scores[tIdx][si] = Number(a.score || 0);
            }
          }
        }

        // attach files metadata if present
        const files = Array.isArray(data.files) ? data.files : [];
        for (const f of files) {
          // map same way using topic_id and indicator_index
          let tIdx = -1;
          if (f.topic_id !== undefined && f.topic_id !== null) {
            tIdx = topics.value.findIndex((t) => Number(t.id) === Number(f.topic_id));
          }
          if (tIdx === -1) continue;

          const idx = String(f.indicator_index || '');
          // ensure files slot exists
          if (!responses.value[id].files) responses.value[id].files = {};
          if (idx === '' || idx === 'undefined') {
            // topic-level file
            responses.value[id].files[tIdx] = { id: f.id, name: f.filename, mime: f.mime };
          } else if (idx.includes('.')) {
            const [si, sj] = idx.split('.').map((x) => Number(x));
            if (!Array.isArray(responses.value[id].files[tIdx])) responses.value[id].files[tIdx] = [];
            if (!Array.isArray(responses.value[id].files[tIdx][si])) responses.value[id].files[tIdx][si] = [];
            responses.value[id].files[tIdx][si][sj] = { id: f.id, name: f.filename, mime: f.mime };
          } else {
            const si = Number(idx);
            if (!Array.isArray(responses.value[id].files[tIdx])) responses.value[id].files[tIdx] = [];
            responses.value[id].files[tIdx][si] = { id: f.id, name: f.filename, mime: f.mime };
          }
        }
      } catch (err) {
        console.error('fetch saved response error', err);
      }
    }
  } catch (e) {
    console.error("fetchMySelfEvaluations error", e);
  }
}

// ========================================
// API FETCH FUNCTIONS - ดึงข้อมูล
// ========================================

async function fetchTopics() {
  try {
    console.debug("fetchTopics: start");
    topicsLoading.value = true;
    // Use relative path so this works in dev and in production
    const res = await fetch("/api/evaluation-topic");
    if (!res.ok) {
      console.warn("fetchTopics: server returned", res.status);
      topics.value = [];
      topicsLoading.value = false;
      return;
    }

    const data = await res.json();

    // Server returns either an array of topics or an object { topics: [...] }
    if (Array.isArray(data)) {
      topics.value = data.map((t) => ({
        id: t.id,
        topic: t.topic || "",
        ref: t.ref || "",
        indicators: Array.isArray(t.indicators) ? t.indicators : [],
      }));
    } else if (data && Array.isArray(data.topics)) {
      topics.value = data.topics.map((t) => ({
        id: t.id,
        topic: t.topic || "",
        ref: t.ref || "",
        indicators: Array.isArray(t.indicators) ? t.indicators : [],
      }));
    } else {
      topics.value = [];
      console.error("fetchTopics: unexpected payload", data);
    }
  } catch (err) {
    topics.value = [];
    console.error("Error fetching topics:", err);
  } finally {
    topicsLoading.value = false;
    console.debug("fetchTopics: done - topics count =", topics.value.length);
  }
}

async function fetchScores() {
  try {
    const res = await fetch("/api/evaluation-scores");
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data) && data.length) {
      scores.value = data.map((s) => ({
        value: Number(s.value),
        label: s.label,
      }));
    }
  } catch (e) {
    console.error("fetchScores error", e);
  }
}

async function fetchAllEvaluations() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch("/api/user", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      localStorage.clear();
      router.push("/login");
      return;
    }

    const userData = await res.json();
    const currentUserId = userData?.user?.id;

    if (currentUserId) {
      const evalRes = await fetch(`/api/evaluation?user_id=${currentUserId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (evalRes.status === 401) {
        localStorage.clear();
        router.push("/login");
        return;
      }

      const data = await evalRes.json();

      if (data?.evaluations && data.evaluations.length > 0) {
        people.value = data.evaluations;
        people.value.forEach((p) => initResponseFor(p.id));
        await fetchMyEvaluated();
      } else {
        error.value = "ไม่พบข้อมูลประเมิน";
      }
    } else {
      error.value = "ไม่สามารถดึงข้อมูลผู้ใช้ได้";
    }
  } catch (e) {
    console.error("fetchAllEvaluations error", e);
    error.value = "เกิดข้อผิดพลาดในการโหลดข้อมูลประเมิน";
  }
}

async function fetchMyEvaluated() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return;

    const res = await fetch("/api/evaluation-responses/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return;

    const data = await res.json();
    const evaluated = data?.evaluated || [];
    if (evaluated.length > 0) {
      // previously we removed evaluated items from `people` which caused the
      // saved self-evaluation forms to disappear after a refresh. Instead of
      // removing them, mark them in mySelfEvaluations so the form remains
      // visible but read-only.
      const set = new Set(evaluated.map((id) => Number(id)));
      for (const p of people.value) {
        if (set.has(Number(p.id))) {
          mySelfEvaluations[p.id] = true;
        }
      }
    }
  } catch (e) {
    console.error("fetchMyEvaluated error", e);
  }
}

/**
 * Fallback for new users: fetch the user's profile and auto-create an evaluation if none exist.
 * This ensures a newly-registered user can immediately see their self-evaluation form.
 */
async function fetchEvaluationSelfFallback() {
  try {
    const token = localStorage.getItem("token");
    if (!token) return;

    // fetch basic user self-eval info
    const res = await fetch("/api/evaluation-self", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const data = await res.json();
    const self = data?.selfEvaluation;
    if (!self) return;

    // Try to create the evaluation row on the server so it becomes real data
    const createRes = await fetch("/api/evaluation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: self.name,
        department: self.department || "",
        image: self.image || "",
      }),
    });

    if (createRes.ok) {
      // reload evaluations to pick up the newly-created record
      await loadEvaluations(self.userId);
    } else {
      // if create fails, at least show a temporary card so user sees UI and can add manually
      const temp = {
        id: `temp-${self.userId}`,
        name: self.name,
        department: self.department || "",
        image: self.image || "",
      };
      evaluationList.value.push(temp);
      // select the new (temp) evaluation and open the modal so user can evaluate
      await selectEvalItem(temp);
      showPeopleModal.value = true;
      // ensure response slots exist for this user
      initResponseFor(temp.id);
      // also ensure topics are ready
      await fetchTopics();
      await fetchAllEvaluations();
      await fetchScores();
    }
  } catch (e) {
    console.error("fetchEvaluationSelfFallback error", e);
  }
}

/**
 * ดึงจำนวนกรรมการ
 */
async function fetchDirectorsCount() {
  try {
    const res = await fetch("/api/directors");
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data)) directorsCount.value = data.length;
  } catch (e) {
    console.error("fetchDirectorsCount error", e);
  }
}

/**
 * ดึงข้อมูลสรุปการประเมิน (จำนวนการประเมิน)
 */
async function fetchEvaluationSummaries() {
  try {
    const res = await fetch("/api/evaluation-summary");
    if (!res.ok) return;
    const data = await res.json();
    evaluationSummaries.value = data.summaries || [];
  } catch (e) {
    console.error("fetchEvaluationSummaries error", e);
  }
}

// ========================================
// EXPORT/PRINT FUNCTIONS - ส่งออกข้อมูล
// ========================================

function exportFeedbackToPDF() {
  if (!selectedEvalItem.value || evaluationFeedback.value.length === 0) {
    return;
  }

  const htmlContent = `
    <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: 'Courier New', monospace;
            margin: 20px;
            line-height: 1.6;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 15px;
          }
          .title {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .info {
            font-size: 14px;
            color: #555;
          }
          .feedback-item {
            margin-bottom: 20px;
            padding: 15px;
            border: 1px solid #ddd;
            border-radius: 5px;
            background-color: #f9f9f9;
          }
          .feedback-label {
            font-weight: bold;
            margin-bottom: 8px;
            font-size: 14px;
            color: #333;
          }
          .feedback-text {
            white-space: pre-wrap;
            word-wrap: break-word;
            font-size: 13px;
            color: #555;
            margin-bottom: 10px;
          }
          .feedback-date {
            font-size: 12px;
            color: #888;
            border-top: 1px solid #ddd;
            padding-top: 8px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">ความคิดเห็นจากกรรมการ</div>
          <div class="info">
            <p><strong>ชื่อ:</strong> ${selectedEvalItem.value.name}</p>
            <p><strong>แผนก:</strong> ${selectedEvalItem.value.department}</p>
            <p><strong>วันที่ส่งออก:</strong> ${new Date().toLocaleString(
              "th-TH"
            )}</p>
          </div>
        </div>

        <div>
          ${evaluationFeedback.value
            .map(
              (feedback, idx) => `
            <div class="feedback-item">
              <div class="feedback-label">ความคิดเห็น ${idx + 1}</div>
              <div class="feedback-text">${
                feedback.comment || "ไม่มีข้อเสนอแนะ"
              }</div>
              <div class="feedback-date">
                วันที่: ${new Date(feedback.created_at).toLocaleString("th-TH")}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(now.getDate()).padStart(2, "0")}`;
  const filename = `ความคิดเห็น_${selectedEvalItem.value.name}_${dateStr}.html`;

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function downloadAttachment(fileId, filename) {
  try {
    const res = await fetch(`/api/evaluation-response-file?id=${fileId}`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.content) return;
    const bstr = atob(data.content);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const blob = new Blob([u8arr], { type: data.mime || "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || data.filename || "file.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error("downloadAttachment error", e);
  }
}

// ========================================
// REQUEST SUBMISSION FUNCTIONS - ยื่นคำร้อง
// ========================================

/**
 * ยืนยันและส่งคำร้องการประเมิน
 */
async function confirmSubmitRequest() {
  saveError.value = "";
  try {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`/api/evaluation-request`, {
      method: "POST",
      headers,
      body: JSON.stringify({ evaluations: evaluationList.value }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      saveError.value = data.error || data.message || "ไม่สามารถยื่นคำร้องได้";
      return;
    }

    // success — close modal and reset evaluation state
    showrequestModal.value = false;

    try {
      const token = localStorage.getItem("token");
      const resUser = await fetch("http://localhost:3000/api/user", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const userData = await resUser.json();
      if (resUser.ok && userData.user) {
        await loadEvaluations(userData.user.id);
      }
    } catch (_) {
      evaluationList.value = [];
      // clear any existing keys on the reactive object
      for (const k of Object.keys(mySelfEvaluations)) {
        delete mySelfEvaluations[k];
      }
      responses.value = {};
      evaluationSummaries.value = [];
    }

    try {
      await fetchDirectorsCount();
    } catch (_) {}
  } catch (e) {
    console.error("confirmSave error", e);
    saveError.value = "เกิดข้อผิดพลาดในการเชื่อมต่อ";
  }
}

/**
 * ตัวห่อ confirmRequest สำหรับ template
 */
async function confirmRequest() {
  return await confirmSubmitRequest();
}

// ========================================
// INITIALIZATION FUNCTIONS - โหลดข้อมูลเริ่มต้น
// ========================================

async function loadUserAndEvaluations() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const resUser = await fetch("http://localhost:3000/api/user", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const userData = await resUser.json();

    if (resUser.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      router.push("/login");
      return;
    }

    if (resUser.ok && userData.user) {
      // keep full profile for fallback values
      userProfile.value = userData.user || null;
      firstname.value = userData.user.firstname || "";
      lastname.value = userData.user.lastname || "";
      // prefill department from profile if not set already
      formData.value.department = formData.value.department || (userProfile.value?.department || "");
      formData.value.name = `${firstname.value} ${lastname.value}`.trim();
      await loadEvaluations(userData.user.id);
    } else {
      console.error("Failed to fetch user:", userData);
    }
  } catch (err) {
    console.error(err);
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    router.push("/login");
  }
}

async function loadEvaluations(userId) {
  try {
    const token = localStorage.getItem("token");
    if (!token || !userId) return;

    const res = await fetch(
      `http://localhost:3000/api/evaluation?user_id=${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await res.json();

    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      router.push("/login");
      return;
    }

    if (res.ok && data.evaluations) {
      evaluationList.value = data.evaluations.map((e) => ({
        id: e.id,
        name: e.name,
        department: e.department,
        image: e.image || "",
        created_at: e.created_at,
      }));
      await fetchMySelfEvaluations();
      if (evaluationList.value.length > 0) {
        await selectEvalItem(evaluationList.value[0]);
        // Auto-open the modal to display evaluation form
        showPeopleModal.value = true;
        isLoading.value = true;
        await fetchTopics();
        await fetchAllEvaluations();
        await fetchScores();
        isLoading.value = false;
      }
    } else {
      // No evaluations returned: try to fetch self-evaluation fallback so the user can evaluate themself
      console.warn(
        "No evaluations found for user; attempting self-eval fallback"
      );
      await fetchEvaluationSelfFallback();
      console.error("Failed to load evaluations:", data);
    }
  } catch (err) {
    console.error("Error loading evaluations:", err);
  }
}

// ========================================
// LIFECYCLE HOOKS
// ========================================

/**
 * เมื่อหน้าเพจโหลด:
 * 1. โหลดข้อมูลผู้ใช้และการประเมิน
 * 2. โหลดข้อมูลคะแนน
 * 3. โหลดจำนวนกรรมการ
 * 4. โหลดข้อมูลสรุป
 * 5. โหลดสถานะการประเมินตนเอง
 */
onMounted(() => {
  loadUserAndEvaluations();
  // ensure topics are loaded immediately so UI forms render correctly
  fetchTopics();
  if (process.client) fetchScores();
  fetchDirectorsCount();
  fetchEvaluationSummaries();
  fetchMySelfEvaluations();
});

/**
 * ตรวจสอบการเปลี่ยนแปลงในรายการการประเมิน
 * จึงต้องรีเฟรชข้อมูลสรุป
 */
watch(evaluationList, () => {
  fetchEvaluationSummaries();
});

// If topics change (new indicators, etc.) ensure all people have response structure
watch(topics, () => {
  for (const p of people.value || []) initResponseFor(p.id);
});
</script>
