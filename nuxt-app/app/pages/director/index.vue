<template>
  <navbar @navbutton="router.push('/dashboard')" />

  <div class="flex">
    <div class="w-1/2 h-screen pl-10 pr-5 pt-10">
      <!-- Main -->
      <div class="w-full min-h-screen">
        <div v-if="isLoading" class="text-center text-lg font-semibold py-10">
          กำลังโหลดข้อมูล...
        </div>

        <div v-else-if="error" class="text-red-600 text-lg font-bold my-8">
          {{ error }}
        </div>

        <!-- show message when there are no pending evaluations to complete -->
        <div v-else-if="visiblePeople.length === 0" class="text-gray-500 text-lg my-8">
          ไม่พบข้อมูลประเมินในระบบ
        </div>

        <div v-else>
          <div
            v-for="person in visiblePeople"
            :key="person.id"
            :id="`person-${person.id}`"
            class="bg-white rounded-lg border shadow-lg w-full p-3 my-4"
          >
            <div class="flex gap-5 items-center px-4 pt-3">
              <img
                v-if="person.image"
                :src="person.image"
                class="w-20 h-20 object-cover rounded-full border"
              />
              <div>
                <div class="flex items-center gap-3">
                  <h1 class="text-xl font-bold">
                    {{ person.name }} - แผนก{{ person.department }}
                  </h1>
                  <span
                    v-if="myEvaluations[person.id]"
                    class="px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm"
                    >บันทึกแล้ว</span
                  >
                </div>
              </div>
            </div>

            <!-- hide the form if this person has already been saved by current user -->
            <form v-if="!myEvaluations[person.id]" class="px-4 mt-4" @submit.prevent="submitEvaluation(person)">
              <div v-if="topics.length === 0" class="text-gray-500">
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

                    <div
                      v-if="
                        Array.isArray(topic.indicators) &&
                        topic.indicators.length
                      "
                      class="mb-2 pl-4 text-sm"
                    >
                      <div
                        v-for="(ind, iidx) in topic.indicators"
                        :key="iidx"
                        class="mb-3"
                      >
                        <div class="w-full">
                          <div class="w-full font-medium text-lg mb-1">
                            {{ `${tIdx + 1}.${iidx + 1}` }}
                            {{
                              typeof ind === "object" && ind !== null
                                ? ind.text || ind.label || JSON.stringify(ind)
                                : ind
                            }}
                          </div>

                          <!-- IF indicator has children: render each child with its own radio group + file -->
                          <div
                            v-if="
                              typeof ind === 'object' &&
                              Array.isArray(ind.children) &&
                              ind.children.length
                            "
                            class="mt-2 pl-4 text-sm text-gray-700 space-y-2 w-full"
                          >
                            <div
                              v-for="(child, cidx) in ind.children"
                              :key="cidx"
                              class="w-full"
                            >
                              <div class="flex flex-col w-full">
                                <!-- LEFT: child text -->
                                <div class="w-full flex items-start gap-3 mb-2">
                                  <span class="font-semibold">
                                    {{ `${tIdx + 1}.${iidx + 1}.${cidx + 1}` }}
                                  </span>
                                  <span class="text-sm">
                                    {{
                                      typeof child === "object" &&
                                      child !== null
                                        ? child.text || child.label
                                        : child
                                    }}
                                  </span>
                                </div>

                                <!-- RIGHT: child score choices + file attach -->
                                <div
                                  class="flex flex-wrap gap-3 w-full items-center"
                                >
                                  <div
                                    v-if="
                                      getFeedbackFilesFor(
                                        person.id,
                                        tIdx,
                                        iidx,
                                        cidx
                                      ).length
                                    "
                                  >
                                    <div
                                      class="flex flex-wrap gap-2 text-sm text-blue-700"
                                    >
                                      <button
                                        type="button"
                                        v-for="(f, idxf) in getFeedbackFilesFor(
                                          person.id,
                                          tIdx,
                                          iidx,
                                          cidx
                                        )"
                                        :key="f.id || idxf"
                                        class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow-lg cursor-pointer inline-flex items-center"
                                        @click="
                                          downloadAttachment(f.id, f.filename)
                                        "
                                      >
                                        หลักฐาน
                                      </button>
                                    </div>
                                  </div>
                                  <div class="flex flex-wrap gap-3">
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
                                          responses[person.id].scores[tIdx][
                                            iidx
                                          ][cidx]
                                        "
                                        class="mr-2"
                                        :disabled="
                                          isSubmitting ||
                                          !canEvaluate ||
                                          myEvaluations[person.id]
                                        "
                                      />
                                      <span class="text-sm text-gray-900">{{
                                        score.label
                                      }}</span>
                                    </label>
                                  </div>

                                  <span
                                    v-if="
                                      responses[person.id]?.files?.[tIdx]?.[
                                        iidx
                                      ]?.[cidx]
                                    "
                                    class="text-sm text-gray-700"
                                  >
                                    {{
                                      responses[person.id].files[tIdx][iidx][
                                        cidx
                                      ].name
                                    }}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <!-- ELSE: no children -> show single indicator-level radio group + file -->
                          <div v-else class="mt-2 flex flex-col w-full">
                            <div
                              class="flex flex-wrap gap-3 w-full items-center"
                            >
                              <div
                                v-if="
                                  getFeedbackFilesFor(person.id, tIdx, iidx)
                                    .length
                                "
                              >
                                <div class="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    v-for="(f, idxf) in getFeedbackFilesFor(
                                      person.id,
                                      tIdx,
                                      iidx
                                    )"
                                    :key="f.id || idxf"
                                    class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow-lg cursor-pointer inline-flex items-center"
                                    @click="
                                      downloadAttachment(f.id, f.filename)
                                    "
                                  >
                                    หลักฐาน
                                  </button>
                                </div>
                              </div>
                              <label
                                v-for="score in scores"
                                :key="score.value"
                                class="inline-flex items-center cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  :name="`score-${person.id}-${tIdx}-${iidx}`"
                                  :value="score.value"
                                  v-model="
                                    responses[person.id].scores[tIdx][iidx]
                                  "
                                  class="mr-2"
                                  :disabled="
                                    isSubmitting ||
                                    !canEvaluate ||
                                    myEvaluations[person.id]
                                  "
                                />
                                <span class="text-sm text-gray-900">{{
                                  score.label
                                }}</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div v-else class="flex flex-col w-full">
                      <div class="flex flex-wrap gap-3 w-full">
                        <label
                          v-for="score in scores"
                          :key="score.value"
                          class="inline-flex items-center cursor-pointer"
                        >
                          <input
                            type="radio"
                            :name="`score-${person.id}-${tIdx}`"
                            :value="score.value"
                            v-model="responses[person.id].scores[tIdx]"
                            class="mr-2"
                            :disabled="
                              isSubmitting ||
                              !canEvaluate ||
                              myEvaluations[person.id]
                            "
                          />
                          {{ score.label }}
                        </label>
                      </div>
                    </div>
                  </div>

                  <textarea
                    placeholder="ความคิดเห็น"
                    v-model="responses[person.id].comment"
                    :disabled="
                      isSubmitting || !canEvaluate || myEvaluations[person.id]
                    "
                    class="bg-white p-2 m-3 w-full border border-gray-300 rounded-lg resize-y min-h-[40px] h-10"
                  ></textarea>

                  <p class="text-red-600">{{ personErrors[person.id] }}</p>

                  <div class="flex justify-end gap-4 items-center">
                    <!-- ปุ่มสรุปผล -->
                    <button
                      type="button"
                      @click.prevent="openSummary(person.id)"
                      class="bg-white text-blue-600 border border-2 border-blue-600 px-4 py-2 text-lg rounded-lg shadow-lg disabled:opacity-50"
                    >
                      สรุปผลการประเมินของผู้รับ
                    </button>

                    <!-- ปุ่มแนบลายเซ็น + แสดงรูป -->
                    <label
  :class="[
    'inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg text-lg cursor-pointer',
    isSubmitting || !canEvaluate || myEvaluations[person.id]
      ? 'opacity-50 cursor-not-allowed'
      : ''
  ]"
>
  <span>แนบลายเซ็น</span>

  <input
    type="file"
    :disabled="isSubmitting || !canEvaluate || myEvaluations[person.id]"
    accept="image/png, image/jpeg"
    class="hidden"
    @change="(e) => onAttachSignature(person.id, e)"
  />
</label>


                    <!-- รูปลายเซ็น -->
                    <div
                      v-if="responses[person.id]?.signature"
                      class="flex items-center gap-2"
                    >
                      <template v-if="responses[person.id].signature.content">
                        <img
                          :src="`data:${
                            responses[person.id].signature.mime
                          };base64,${responses[person.id].signature.content}`"
                          alt="signature"
                          class="w-10 h-10 object-contain rounded border bg-white"
                        />
                      </template>

                      <template v-else>
                        <button
                          type="button"
                          class="px-2 py-1 rounded bg-blue-600 text-white text-sm"
                          @click.prevent="
                            previewResponseFile(responses[person.id].signature)
                          "
                        >
                          ดูลายเซ็น
                        </button>
                      </template>
                    </div>

                    <!-- ปุ่มบันทึก -->
                    <button
                      type="submit"
                      :disabled="
                        isSubmitting || !canEvaluate || myEvaluations[person.id]
                      "
                      class="bg-green-600 px-4 py-2 text-white text-lg rounded-lg shadow-lg disabled:opacity-50"
                    >
                      {{ isSubmitting ? "กำลังบันทึก..." : "บันทึก" }}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
    <div class="w-1/2 h-screen pl-10 pr-5 pt-12">
      <div class="w-full min-h-screen">
        <h2 class="text-xl font-bold mb-4">รายการที่บันทึกแล้ว</h2>

        <div
          v-if="Object.keys(myEvaluations).length === 0"
          class="text-gray-500"
        >
          ยังไม่มีรายการที่บันทึก
        </div>

        <div v-else class="space-y-3">
          <div
            v-for="personId in Object.keys(myEvaluations).filter(
              (id) => myEvaluations[id]
            )"
            :key="personId"
            class="bg-white rounded-lg border shadow p-3"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-3">
                <img
                  v-if="
                    (people.find((p) => p.id === Number(personId)) || {}).image
                  "
                  :src="
                    (people.find((p) => p.id === Number(personId)) || {}).image
                  "
                  class="w-12 h-12 object-cover rounded-full border"
                />
                <div>
                  <div class="font-semibold">
                    {{
                      (people.find((p) => p.id === Number(personId)) || {})
                        .name || `ID: ${personId}`
                    }}
                  </div>
                  <div class="text-sm text-gray-500">
                    {{
                      (people.find((p) => p.id === Number(personId)) || {})
                        .department || ""
                    }}
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  :disabled="deletingSignature[personId]"
                  class="px-3 py-1 rounded-lg bg-gray-200 text-sm bg-red-600 text-white disabled:opacity-50"
                  @click.prevent="openCancelSignature(personId)"
                >
                  ยกเลิกการลงนาม
                </button>
              </div>
            </div>

            <div
              v-if="expandedSaved[personId]"
              class="mt-3 text-sm text-gray-700"
            >
              <div class="mb-2">
                <div class="font-semibold mb-1">ความคิดเห็น</div>
                <div class="bg-gray-50 p-2 rounded border text-sm">
                  {{ responses[personId]?.comment || "ไม่มีความคิดเห็น" }}
                </div>
              </div>

              <div class="mb-2">
                <div class="font-semibold mb-1">ไฟล์แนบ</div>
                <div
                  v-if="listSavedFiles(personId).length === 0"
                  class="text-gray-500"
                >
                  ไม่มีไฟล์แนบ
                </div>
                <div v-else class="flex flex-wrap gap-2">
                  <button
                    v-for="(f, idx) in listSavedFiles(personId)"
                    :key="f.id || f.name || idx"
                    type="button"
                    class="bg-blue-600 text-white px-2 py-1 rounded-lg shadow inline-flex items-center text-sm"
                    @click="previewResponseFile(f)"
                  >
                    {{ f.name || f.filename || "ไฟล์" }}
                  </button>
                </div>
              </div>

              <div class="text-xs text-gray-500 mt-1">
                (กดปุ่มเพื่อดูไฟล์ —
                จะเปิดในแท็บใหม่หรือลงไฟล์ถ้าตัวเบราว์เซอร์บล็อกหน้าต่างใหม่)
              </div>
            </div>
          </div>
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

  <!-- Confirm modal for cancel signature / open for re-evaluate -->
  <ConfirmModal
    v-model="showCancelModal"
    title="ยืนยันการยกเลิกการลงนาม"
    :message="cancelMessage"
    :error="cancelError"
    confirmText="ยืนยัน"
    cancelText="ยกเลิก"
    @confirm="confirmCancelSavedSignature"
  />

  <!-- Summary modal: topic → indicator → sub-indicator → score table -->
  <div
    v-if="showSummaryModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
  >
    <div
      class="bg-white rounded-lg w-/12 max-w-4xl mx-auto p-6 shadow-lg overflow-y-auto max-h-[85vh]"
    >
      <div class="flex items-center justify-between mb-4">
        <div>
          <div class="text-lg font-bold">
            สรุปผลการประเมินของผู้รับ:
            {{ summaryPerson?.name || summaryPerson?.id }}
          </div>
          <div class="text-xs text-gray-500">ID: {{ summaryPerson?.id }}</div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 text-sm font-bold"
            @click="closeSummary"
          >
            X
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table
          class="table-auto w-full border-collapse border border-gray-200 text-sm"
        >
          <thead>
            <tr class="bg-gray-100 text-left">
              <th class="border p-2 w-3/4">
                หัวข้อ / ตัวชี้วัด / ตัวชี้วัดย่อย
              </th>
              <th class="border p-2 text-center w-1/12">1</th>
              <th class="border p-2 text-center w-1/12">2</th>
              <th class="border p-2 text-center w-1/12">3</th>
              <th class="border p-2 text-center w-1/12">4</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="summaryRows.length === 0">
              <td colspan="5" class="p-3 text-center text-gray-500">
                ไม่มีข้อมูลคะแนนที่แสดงได้
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="(r, idx) in summaryRows"
                :key="idx"
                class="odd:bg-white even:bg-gray-50 align-top"
              >
                <td class="border p-2 align-top">
                  <div class="flex flex-col">
                    <div v-if="r.level === 'topic'" class="font-semibold">
                      {{ r.num }} ) {{ r.topic }}
                    </div>
                    <div
                      v-else-if="r.level === 'indicator-parent'"
                      class="font-semibold pl-2"
                    >
                      {{ r.num }} {{ r.indicator }}
                    </div>
                    <div v-else-if="r.level === 'indicator'" class="pl-4">
                      {{ r.num }} {{ r.indicator }}
                    </div>
                    <div v-else class="pl-8 text-sm text-gray-700">
                      {{ r.num }} {{ r.sub }}
                    </div>
                  </div>
                </td>

                <td class="border p-2 text-center align-top">
                  <span v-if="Number(r.selfRawScore) === 1">✓</span>
                </td>
                <td class="border p-2 text-center align-top">
                  <span v-if="Number(r.selfRawScore) === 2">✓</span>
                </td>
                <td class="border p-2 text-center align-top">
                  <span v-if="Number(r.selfRawScore) === 3">✓</span>
                </td>
                <td class="border p-2 text-center align-top">
                  <span v-if="Number(r.selfRawScore) === 4">✓</span>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import ConfirmModal from "../../components/confirmmodal.vue";

// ========================================
// 1. พื้นฐาน & Router
// ========================================
const router = useRouter();

// ========================================
// 2. ข้อมูลผู้ใช้
// ========================================
const user = ref({ id: null, firstname: "", lastname: "" });

// ========================================
// 3. ข้อมูลการประเมิน
// ========================================
const people = ref([]);
const topics = ref([]);
const scores = ref([]);

// ========================================
// 4. ข้อมูลการตอบแบบประเมิน
// ========================================
const responses = ref({});
// feedback from other evaluators (map of evaluationId -> array of response objects)
const evaluationFeedback = ref({});
// map of evaluationId -> whether the current director already saved a response
const myEvaluations = ref({});
const expandedSaved = ref({});

// ========================================
// 5. สถานะการแสดงผล & Error
// ========================================
const error = ref("");
const personErrors = ref({});
const isLoading = ref(false);
const isSubmitting = ref(false);

// ========================================
// 6. ข้อมูลช่วงเวลาประเมิน
// ========================================
const evalTime = ref({ start: null, end: null });
const now = ref(new Date());

/**
 * ตรวจสอบว่าอยู่ในช่วงเวลาที่สามารถประเมินได้หรือไม่
 * true = เป็นเวลาประเมิน, false = ปิดให้ประเมิน
 */
const canEvaluate = computed(() => {
  if (!evalTime.value.start || !evalTime.value.end) return false;
  const start = new Date(evalTime.value.start);
  const end = new Date(evalTime.value.end);
  return now.value >= start && now.value <= end;
});

// left-column: people that are pending for the current director (exclude already-saved)
const visiblePeople = computed(() => {
  try {
    return (people.value || []).filter((p) => !myEvaluations.value[String(p.id)]);
  } catch (e) {
    return people.value || [];
  }
});

// ========================================
// 7. Modal Confirmation
// ========================================
const showSaveModal = ref(false);
const saveError = ref("");
const saveTargetId = ref(null);
// cancel signature modal state
const showCancelModal = ref(false);
const cancelError = ref("");
const cancelTargetId = ref(null);
const cancelAction = ref(""); // 'local' or 'server'
const cancelMessage = ref("");
const showSummaryModal = ref(false);
const summaryTargetId = ref(null);
const selfResponses = ref({});
const deletingSignature = ref({});

// Fetch base64 content for a saved response file (we use this to populate signature.content)
async function fetchSignatureContent(personId) {
  try {
    const sig = responses.value[personId]?.signature;
    if (!sig || !sig.id || sig.content) return;

    const res = await fetch(`/api/evaluation-response-file?id=${sig.id}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.content) {
      // populate signature content so the <img> src can use it
      responses.value[personId].signature.content = data.content;
      // ensure MIME is set
      responses.value[personId].signature.mime = data.mime || responses.value[personId].signature.mime;
    }
  } catch (e) {
    console.error('fetchSignatureContent error', e);
  }
}

// ========================================
// HELPER FUNCTIONS

// Max attachment size used in the UI and client validation (in bytes and MB)
const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8MB default — keep in sync with server MAX_ATTACHMENT_BYTES
const MAX_ATTACHMENT_MB = Math.round(MAX_ATTACHMENT_BYTES / (1024 * 1024));

// signature image limits (director signatures should be small)
const MAX_SIGNATURE_BYTES = 2 * 1024 * 1024; // 2MB
const MAX_SIGNATURE_MB = Math.round(MAX_SIGNATURE_BYTES / (1024 * 1024));
// ========================================

/**
 * สร้างโครงสร้างข้อมูลการตอบแบบประเมินสำหรับคนหนึ่ง
 */
function initResponseFor(personId) {
  if (!responses.value[personId]) {
    responses.value[personId] = { scores: {}, comment: "", files: {} };
  }

  // ensure slots per topic/indicator
  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx] || {};
    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];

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

      // for indicators that have children, create nested arrays for child scores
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
          if (Array.isArray(responses.value[personId].scores[tIdx][i])) {
            responses.value[personId].scores[tIdx][i] = null;
          } else if (responses.value[personId].scores[tIdx][i] === undefined) {
            responses.value[personId].scores[tIdx][i] = null;
          }
        }
      }
    } else {
      if (Array.isArray(responses.value[personId].scores[tIdx])) {
        responses.value[personId].scores[tIdx] = null;
      } else if (responses.value[personId].scores[tIdx] === undefined) {
        responses.value[personId].scores[tIdx] = null;
      }
    }
    // ensure files structure mirrors scores for indicator-level attachments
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

      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i];
        const children = Array.isArray(ind && ind.children) ? ind.children : [];
        if (children.length > 0) {
          if (!Array.isArray(responses.value[personId].files[tIdx][i]))
            responses.value[personId].files[tIdx][i] = new Array(
              children.length
            ).fill(null);
        } else {
          if (Array.isArray(responses.value[personId].files[tIdx][i]))
            responses.value[personId].files[tIdx][i] = null;
        }
      }
    } else {
      if (Array.isArray(responses.value[personId].files[tIdx])) {
        responses.value[personId].files[tIdx] = null;
      } else if (responses.value[personId].files[tIdx] === undefined) {
        responses.value[personId].files[tIdx] = null;
      }
    }
  }
}

// ========================================
// API FETCH FUNCTIONS - ดึงข้อมูล
// ========================================

/**
 * ดึงข้อมูลคะแนน (ระดับ 1-4)
 */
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

/**
 * ดึงข้อมูลหัวข้อการประเมิน
 */
async function fetchTopics() {
  try {
    const res = await fetch("/api/evaluation-topic");
    if (!res.ok) return;
    const data = await res.json();
    topics.value = Array.isArray(data)
      ? data.map((t) => ({
          ...t,
          indicators: Array.isArray(t.indicators) ? t.indicators : [],
        }))
      : [];
  } catch {
    // ไม่ต้องแสดง error
  }
}

// Ensure responses are created for new/updated topics
watch(topics, () => {
  for (const p of people.value || []) initResponseFor(p.id);
});

/**
 * ดึงข้อมูลผู้ใช้ปัจจุบัน
 * ถ้าไม่มี token ให้ไปหน้า login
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

    if (res.status === 401) {
      localStorage.clear();
      router.push("/login");
      return;
    }

    if (!res.ok) {
      router.push("/login");
      return;
    }

    const data = await res.json();
    if (data?.user) user.value = data.user;
  } catch {
    error.value = "ไม่สามารถโหลดข้อมูลผู้ใช้ได้";
  }
}

/**
 * ดึงรายชื่อคนที่ต้องประเมิน
 * และสร้างโครงสร้างการตอบแบบประเมินให้คนแต่ละคน
 */
async function fetchAllEvaluations() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const res = await fetch("/api/evaluation", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      localStorage.clear();
      router.push("/login");
      return;
    }

    const data = await res.json();

    if (data?.evaluations) {
      // only show evaluations where the owner has submitted a self-evaluation
      people.value = data.evaluations.filter((e) => Boolean(e.has_self));
      people.value.forEach((p) => initResponseFor(p.id));
      // fetch feedback/attachments for each evaluation so director can view attachments uploaded by others
      await Promise.all(
        (people.value || []).map((p) => fetchFeedbackFor(p.id).catch(() => {}))
      );
      await fetchMyEvaluated();
    } else {
      error.value = "ไม่พบข้อมูลประเมิน";
    }
  } catch {
    error.value = "เกิดข้อผิดพลาดในการโหลดข้อมูลประเมิน";
  }
}

async function fetchFeedbackFor(evalId) {
  if (!evalId) return;
  try {
    const res = await fetch(`/api/evaluation-feedback?evalId=${evalId}`);
    if (!res.ok) return;
    const data = await res.json();
    // store array of responses (each may contain .files array)
    evaluationFeedback.value[evalId] = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error("fetchFeedbackFor error", e);
    evaluationFeedback.value[evalId] = [];
  }
}

// return an array of file metas for a specific evaluation/topic/indicator (supports child index)
function getFeedbackFilesFor(evalId, tIdx, iidx, cidx = null) {
  try {
    const list = evaluationFeedback.value?.[evalId] || [];
    if (!Array.isArray(list) || list.length === 0) return [];

    const files = [];
    const topicId = topics.value?.[tIdx]?.id;
    const desiredIndex =
      typeof cidx === "number" ? `${iidx}.${cidx}` : String(iidx);

    for (const resp of list) {
      const fl = Array.isArray(resp.files) ? resp.files : [];
      for (const f of fl) {
        // match by topic_id if present, and by indicator_index if present
        // indicator_index in DB can be NULL, number or string like '1.0'
        const idx =
          f.indicator_index !== null && f.indicator_index !== undefined
            ? String(f.indicator_index)
            : null;
        const tid =
          f.topic_id !== null && f.topic_id !== undefined
            ? String(f.topic_id)
            : null;

        // match indicator index
        if (idx !== null && idx === desiredIndex) {
          // if topic_id exists we should also match it (when topic ids are provided)
          if (topicId && tid !== null) {
            if (String(topicId) === tid) files.push(f);
            continue;
          }
          files.push(f);
        }
      }
    }

    // (no local signature injected here) — this helper only returns feedback files
    return files;
  } catch (e) {
    console.error("getFeedbackFilesFor error", e);
    return [];
  }
}

/**
 * ดึงรายชื่อคนที่ฉันประเมินแล้ว
 * และลบออกจากรายการ people เพื่อไม่แสดงในหน้า
 */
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
      // mark evaluations as already evaluated by this director and fetch saved answers so
      // the director can review their previous responses (read-only)
      for (const id of evaluated) {
        // store flag that we've evaluated this person
        myEvaluations.value[id] = true;
        // ensure the person exists in the left-hand list — if they were not present
        // (e.g. filtered out earlier) fetch their evaluation record and add it so
        // the director can still review the saved result on the left
        const exists = (people.value || []).some(
          (p) => String(p.id) === String(id)
        );
        if (!exists) {
          try {
            const token = localStorage.getItem("token");
            const evRes = await fetch(
              `/api/evaluation?evaluationId=${encodeURIComponent(id)}`,
              {
                headers: { Authorization: token ? `Bearer ${token}` : "" },
              }
            );
            if (evRes.ok) {
              const evData = await evRes.json();
              const rows = evData?.evaluations || [];
              const row = Array.isArray(rows) && rows.length ? rows[0] : null;
              if (row) {
                // push to people so the left column shows this saved person
                people.value.push(row);
                // ensure a response structure is initialized
                initResponseFor(id);
              }
            }
          } catch (err) {
            console.error("fetch evaluation for saved person failed", err);
          }
        }
        // ensure response structure exists (init above too if we added the person)
        initResponseFor(id);

        try {
          const token = localStorage.getItem("token");
          const evalRes = await fetch(
            `/api/evaluation-response?evaluationId=${encodeURIComponent(id)}`,
            {
              headers: { Authorization: token ? `Bearer ${token}` : "" },
            }
          );
          if (!evalRes.ok) continue;
          const rdata = await evalRes.json();
          // fill comment
          responses.value[id].comment =
            rdata.comment || responses.value[id].comment || "";

          const answers = Array.isArray(rdata.answers) ? rdata.answers : [];
          for (const a of answers) {
            let tIdx = -1;
            if (a.topic_id !== undefined && a.topic_id !== null) {
              tIdx = topics.value.findIndex(
                (t) => Number(t.id) === Number(a.topic_id)
              );
            }
            if (tIdx === -1 && a.topic) {
              tIdx = topics.value.findIndex((t) => t.topic === a.topic);
            }
            if (tIdx === -1) continue;

            if (a.indicator_index === undefined || a.indicator_index === null) {
              responses.value[id].scores[tIdx] = Number(a.score || 0);
            } else {
              const idx = String(a.indicator_index);
              if (idx.includes(".")) {
                const [si, sj] = idx.split(".").map((x) => Number(x));
                if (!Array.isArray(responses.value[id].scores[tIdx]))
                  responses.value[id].scores[tIdx] = [];
                if (!Array.isArray(responses.value[id].scores[tIdx][si]))
                  responses.value[id].scores[tIdx][si] = [];
                responses.value[id].scores[tIdx][si][sj] = Number(a.score || 0);
              } else {
                const si = Number(idx);
                if (!Array.isArray(responses.value[id].scores[tIdx]))
                  responses.value[id].scores[tIdx] = [];
                responses.value[id].scores[tIdx][si] = Number(a.score || 0);
              }
            }
          }

          // attach files metadata if present
          const files = Array.isArray(rdata.files) ? rdata.files : [];
          for (const f of files) {
            let tIdx = -1;
            if (f.topic_id !== undefined && f.topic_id !== null) {
              tIdx = topics.value.findIndex(
                (t) => Number(t.id) === Number(f.topic_id)
              );
            }
            if (tIdx === -1) continue;

            const idx = String(f.indicator_index || "");
            // special-case: server may store signatures with indicator_index === 'signature'
            if (idx === "signature") {
              // store as responses.value[id].signature meta (no content on load)
              if (!responses.value[id])
                responses.value[id] = { scores: {}, comment: "", files: {} };
              responses.value[id].signature = {
                id: f.id,
                name: f.filename,
                mime: f.mime,
              };
              continue;
            }
            if (!responses.value[id].files) responses.value[id].files = {};
            if (idx === "" || idx === "undefined") {
              responses.value[id].files[tIdx] = {
                id: f.id,
                name: f.filename,
                mime: f.mime,
              };
            } else if (idx.includes(".")) {
              const [si, sj] = idx.split(".").map((x) => Number(x));
              if (!Array.isArray(responses.value[id].files[tIdx]))
                responses.value[id].files[tIdx] = [];
              if (!Array.isArray(responses.value[id].files[tIdx][si]))
                responses.value[id].files[tIdx][si] = [];
              responses.value[id].files[tIdx][si][sj] = {
                id: f.id,
                name: f.filename,
                mime: f.mime,
              };
            } else {
              const si = Number(idx);
              if (!Array.isArray(responses.value[id].files[tIdx]))
                responses.value[id].files[tIdx] = [];
              responses.value[id].files[tIdx][si] = {
                id: f.id,
                name: f.filename,
                mime: f.mime,
              };
            }
          }

          // if we loaded a signature file meta for this saved response, fetch its base64 content
          await fetchSignatureContent(id);
        } catch (err) {
          console.error("fetch saved response error", err);
        }
      }
    }
  } catch (e) {
    console.error("fetchMyEvaluated error", e);
  }
}

/**
 * ดึงข้อมูลช่วงเวลาที่เปิดให้ประเมิน
 */
async function fetchEvalTime() {
  try {
    const res = await fetch("/api/evaluation-time");
    const data = await res.json();
    evalTime.value = data;
  } catch {
    evalTime.value = { start: null, end: null };
  }
}

// ========================================
// FORM SUBMISSION FUNCTIONS - บันทึกข้อมูล
// ========================================

/**
 * ตรวจสอบและส่งข้อมูลการประเมิน
 * 1. ตรวจสอบว่าเลือกคะแนนทั้งหมด
 * 2. ตรวจสอบว่ากรอกความคิดเห็น
 * 3. เปิด modal ยืนยันการบันทึก
 */
async function submitEvaluation(person) {
  if (isSubmitting.value) return;

  initResponseFor(person.id);

  const personResponses = responses.value[person.id] || { scores: {} };
  // validate per-topic / per-indicator (including child indicators)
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

  // require signature before opening confirm modal
  const sig = responses.value[person.id]?.signature;
  if (!sig || (!sig.content && !sig.id)) {
    personErrors.value[person.id] = "กรุณาแนบลายเซ็นก่อนบันทึก";
    return;
  }

  // เปิด confirmation modal
  saveTargetId.value = person.id;
  saveError.value = "";
  showSaveModal.value = true;
}

/**
 * ยืนยันและบันทึกข้อมูลการประเมิน
 * 1. ตรวจสอบอีกครั้ง
 * 2. ส่งไปเซิร์ฟเวอร์
 * 3. ลบออกจากรายการ
 */
async function confirmSave() {
  if (!saveTargetId.value) return;
  const personId = saveTargetId.value;

  // ตรวจสอบคะแนน
  const personResponses = responses.value[personId] || { scores: {} };
  // validate per-topic / per-indicator (support nested children)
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
  if (missingScores) {
    saveError.value = "กรุณาเลือกคะแนนทุกหัวข้อก่อนบันทึก";
    return;
  }

  // ตรวจสอบความคิดเห็น
  const commentText = (responses.value[personId].comment || "")
    .toString()
    .trim();
  if (commentText === "") {
    saveError.value = "กรุณากรอกความคิดเห็นก่อนบันทึก";
    return;
  }

  // ensure signature exists before saving
  const sig = responses.value[personId]?.signature;
  if (!sig || (!sig.content && !sig.id)) {
    saveError.value = "กรุณาแนบลายเซ็นก่อนบันทึก";
    isSubmitting.value = false;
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
                score: Number((slot[i] && slot[i][j]) || 0),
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

    // attachments are optional for director responses — no validation required here

    const body = {
      evaluationId: personId,
      answers,
      comment: responses.value[personId].comment || "",
    };

    // Prepare file attachments (flatten structure)
    const filesPayload = [];
    try {
      const filesObj = responses.value[personId].files || {};
      for (const tIdxStr of Object.keys(filesObj)) {
        const tIdx = Number(tIdxStr);
        const slot = filesObj[tIdx];
        if (Array.isArray(slot)) {
          for (let i = 0; i < slot.length; i++) {
            const cell = slot[i];
            if (Array.isArray(cell)) {
              // child files
              for (let j = 0; j < cell.length; j++) {
                const f = cell[j];
                if (f && f.content) {
                  filesPayload.push({
                    filename: f.name || f.filename || "attachment",
                    mime: f.mime || f.type || "application/octet-stream",
                    size: f.size || null,
                    content: f.content,
                    topic_id: f.topic_id || null,
                    indicator_index:
                      f.indicator_index !== undefined
                        ? String(f.indicator_index)
                        : `${i}.${j}`,
                  });
                }
              }
            } else if (cell && cell.content) {
              const f = cell;
              filesPayload.push({
                filename: f.name || f.filename || "attachment",
                mime: f.mime || f.type || "application/octet-stream",
                size: f.size || null,
                content: f.content,
                topic_id: f.topic_id || null,
                indicator_index:
                  f.indicator_index !== undefined
                    ? String(f.indicator_index)
                    : String(i),
              });
            }
          }
        } else if (slot && slot.content) {
          const f = slot;
          filesPayload.push({
            filename: f.name || f.filename || "attachment",
            mime: f.mime || f.type || "application/octet-stream",
            size: f.size || null,
            content: f.content,
            topic_id: f.topic_id || null,
            indicator_index:
              f.indicator_index !== undefined
                ? String(f.indicator_index)
                : null,
          });
        }
      }
    } catch (e) {
      console.warn("prepare files payload failed", e);
    }

    // include signature image (if present)
    try {
      const sig = responses.value[personId].signature;
      if (sig && sig.content) {
        filesPayload.push({
          filename: sig.name || "signature",
          mime: sig.mime || "image/png",
          size: sig.size || null,
          content: sig.content,
          topic_id: null,
          // mark as special indicator_index so server knows this is a signature
          indicator_index: "signature",
        });
      }
    } catch (e) {
      console.warn("attach signature payload failed", e);
    }

    const token = localStorage.getItem("token");
    const res = await fetch("/api/evaluation-response", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ ...body, files: filesPayload }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      saveError.value = data?.error || "ไม่สามารถบันทึกผลการประเมินได้";
      return;
    }

    // สำเร็จ: แสดงว่าได้บันทึกแล้ว (keep the person visible and mark evaluated)
    personErrors.value[personId] = "";
    myEvaluations.value[personId] = true;
    // If this person was not already in the left list, fetch their evaluation record and add them
    const exists = (people.value || []).some(
      (p) => String(p.id) === String(personId)
    );
    if (!exists) {
      try {
        const token = localStorage.getItem("token");
        const evRes = await fetch(
          `/api/evaluation?evaluationId=${encodeURIComponent(personId)}`,
          {
            headers: { Authorization: token ? `Bearer ${token}` : "" },
          }
        );
        if (evRes.ok) {
          const evData = await evRes.json();
          const rows = evData?.evaluations || [];
          const row = Array.isArray(rows) && rows.length ? rows[0] : null;
          if (row) {
            people.value.push(row);
            initResponseFor(personId);
          }
        }
      } catch (err) {
        console.error("fetch evaluation after save failed", err);
      }
    }
    // keep responses.value[personId] so the director can review his saved data
    showSaveModal.value = false;
    saveTargetId.value = null;
  } catch (e) {
    console.error("confirmSave error", e);
    saveError.value = "เกิดข้อผิดพลาดขณะบันทึก";
  } finally {
    isSubmitting.value = false;
  }
}

// read file as base64 (strip data: prefix)
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const result = reader.result || "";
      // reader.result looks like 'data:application/pdf;base64,<BASE64>'
      const parts = result.split(",");
      resolve(parts.length > 1 ? parts[1] : parts[0]);
    };
    reader.readAsDataURL(file);
  });
}

// ---------- SUMMARY POPUP HELPERS ----------
function openSummary(personId) {
  summaryTargetId.value = personId;
  // fetch self-response for this evaluation (owner's self-evaluation) if not already loaded
  (async () => {
    try {
      if (!selfResponses.value[personId]) {
        const token = localStorage.getItem("token");
        const res = await fetch(
          `/api/evaluation-self-response?evaluationId=${encodeURIComponent(
            personId
          )}`,
          {
            headers: { Authorization: token ? `Bearer ${token}` : "" },
          }
        );
        if (res.ok) {
          const data = await res.json();
          // store raw response object (found:false when not present)
          selfResponses.value[personId] = data;
        } else {
          selfResponses.value[personId] = { found: false };
        }
      }
    } catch (e) {
      console.error("fetch self response for summary error", e);
      selfResponses.value[personId] = { found: false };
    }
    showSummaryModal.value = true;
  })();
}

function closeSummary() {
  summaryTargetId.value = null;
  showSummaryModal.value = false;
}

function getScoreLabel(val) {
  if (val === undefined || val === null) return "-";
  const num = Number(val);
  const s = (scores.value || []).find((x) => Number(x.value) === num);
  return s ? s.label : String(val);
}

// Helper: extract numeric score from a list of answers (returned by evaluation-self-response GET)
function getScoreFromAnswers(answers, topic, i = null, j = null) {
  if (!Array.isArray(answers) || answers.length === 0) return null;

  // Try to match by topic_id if available, otherwise fall back to topic text
  const topicId = topic?.id;

  for (const a of answers) {
    // topic match
    let topicMatches = false;
    if (
      a.topic_id !== undefined &&
      a.topic_id !== null &&
      topicId !== undefined
    ) {
      topicMatches = Number(a.topic_id) === Number(topicId);
    } else if (a.topic && topic && String(a.topic) === String(topic.topic)) {
      topicMatches = true;
    } else if (a.topic_id === undefined && a.topic === undefined) {
      // if answer doesn't contain topic meta, skip — cannot match reliably
      topicMatches = false;
    } else {
      // last resort, if topic text not available, continue
      topicMatches = false;
    }

    if (!topicMatches) continue;

    // indicator index matching
    const idx =
      a.indicator_index !== undefined && a.indicator_index !== null
        ? String(a.indicator_index)
        : "";

    if (i === null && j === null) {
      // topic-level answer: indicator_index empty or null
      if (idx === "" || idx === "undefined") return Number(a.score || 0);
    } else if (i !== null && j === null) {
      // top-level indicator (no child) — idx should equal i
      if (idx !== "" && !idx.includes(".") && Number(idx) === Number(i))
        return Number(a.score || 0);
    } else if (i !== null && j !== null) {
      // child indicator — idx should be like 'i.j'
      if (idx === `${i}.${j}`) return Number(a.score || 0);
    }
  }

  return null;
}

function buildSummaryRows(personId) {
  const rows = [];
  if (!personId || !topics.value || !Array.isArray(topics.value)) return rows;

  for (let tIdx = 0; tIdx < topics.value.length; tIdx++) {
    const topic = topics.value[tIdx] || {};
    const topicLabel = topic.topic || `หัวข้อ ${tIdx + 1}`;
    const topicNum = `${tIdx + 1}`;

    const indicators = Array.isArray(topic.indicators) ? topic.indicators : [];
    if (!indicators.length) {
      // topic-level score
      const raw = responses.value[personId]?.scores?.[tIdx];
      const selfAns =
        selfResponses.value[personId] && selfResponses.value[personId].found
          ? selfResponses.value[personId].answers
          : [];
      const selfRaw = getScoreFromAnswers(selfAns, topic, null, null);
      rows.push({
        level: "topic",
        num: topicNum,
        topic: topicLabel,
        indicator: null,
        sub: null,
        rawScore: raw,
        selfRawScore: selfRaw,
        scoreLabel: getScoreLabel(raw),
      });
      continue;
    }

    for (let i = 0; i < indicators.length; i++) {
      const ind = indicators[i];
      const indLabel =
        typeof ind === "object" && ind !== null ? ind.text || ind.label : ind;
      const indNum = `${topicNum}.${i + 1}`;
      const children = Array.isArray(ind && ind.children) ? ind.children : [];

      if (!children.length) {
        const raw = responses.value[personId]?.scores?.[tIdx]?.[i];
        const selfAns =
          selfResponses.value[personId] && selfResponses.value[personId].found
            ? selfResponses.value[personId].answers
            : [];
        const selfRaw = getScoreFromAnswers(selfAns, topic, i, null);
        rows.push({
          level: "indicator",
          num: indNum,
          topic: topicLabel,
          indicator: indLabel,
          sub: null,
          rawScore: raw,
          selfRawScore: selfRaw,
          scoreLabel: getScoreLabel(raw),
        });
      } else {
        // parent indicator row to label group
        rows.push({
          level: "indicator-parent",
          num: indNum,
          topic: topicLabel,
          indicator: indLabel,
          sub: null,
          rawScore: null,
          scoreLabel: "-",
        });
        for (let j = 0; j < children.length; j++) {
          const child = children[j];
          const childLabel =
            typeof child === "object" && child !== null
              ? child.text || child.label
              : child;
          const childNum = `${indNum}.${j + 1}`;
          const raw = responses.value[personId]?.scores?.[tIdx]?.[i]?.[j];
          const selfAns =
            selfResponses.value[personId] && selfResponses.value[personId].found
              ? selfResponses.value[personId].answers
              : [];
          const selfRaw = getScoreFromAnswers(selfAns, topic, i, j);
          rows.push({
            level: "sub",
            num: childNum,
            topic: topicLabel,
            indicator: indLabel,
            sub: childLabel,
            rawScore: raw,
            selfRawScore: selfRaw,
            scoreLabel: getScoreLabel(raw),
          });
        }
      }
    }
  }

  return rows;
}

const summaryRows = computed(() =>
  summaryTargetId.value ? buildSummaryRows(summaryTargetId.value) : []
);
const summaryPerson = computed(() => {
  if (!summaryTargetId.value) return null;
  const idNum = Number(summaryTargetId.value);
  return (
    (people.value || []).find((p) => Number(p.id) === idNum) || {
      id: idNum,
      name: `ID: ${idNum}`,
    }
  );
});

// download an attachment (fetch base64 content by file id and trigger browser download)
async function downloadAttachment(fileId, filename) {
  try {
    // fetch the base64 content for the file
    const res = await fetch(`/api/evaluation-response-file?id=${fileId}`);
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.content) return;

    // convert base64 to binary
    const bstr = atob(data.content);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);

    // create blob and open in new tab — this previews the file (PDFs will open in browser if supported)
    const blob = new Blob([u8arr], { type: data.mime || "application/pdf" });
    const url = URL.createObjectURL(blob);

    // open in a new tab/window
    const win = window.open(url, "_blank");
    if (win) {
      // focus the new window (best effort) and leave the object URL available
      win.focus();
      // optionally revoke after some time — keep it for a short period so the new tab can load
      setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
    } else {
      // If popup blocked, fallback to download
      const a = document.createElement("a");
      a.href = url;
      a.download = filename || data.filename || "file.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  } catch (e) {
    console.error("downloadAttachment error", e);
  }
}

// Attach file to a given person's tIdx/iidx slot
// signature supports optional child index: onAttachFile(personId, tIdx, iidx, cidx, event)
async function onAttachFile(personId, tIdx, iidx, cidxOrEvent, maybeEvent) {
  try {
    let cidx;
    let event = cidxOrEvent;
    if (typeof cidxOrEvent === "number" || typeof cidxOrEvent === "string") {
      cidx = Number(cidxOrEvent);
      event = maybeEvent;
    }

    const file = event?.target?.files?.[0];
    if (!file) return;

    // Accept only PDFs for now
    if (file.type !== "application/pdf") {
      personErrors.value[personId] = "รองรับไฟล์ PDF เท่านั้น";
      event.target.value = "";
      return;
    }

    // max size (use shared value)
    const maxSize = MAX_ATTACHMENT_BYTES;
    if (file.size && file.size > maxSize) {
      personErrors.value[
        personId
      ] = `ขนาดไฟล์ต้องไม่เกิน ${MAX_ATTACHMENT_MB}MB`;
      event.target.value = "";
      return;
    }

    // ensure data structure exists
    initResponseFor(personId);

    const base64 = await readFileAsBase64(file);

    // store into responses structure
    if (!responses.value[personId].files) responses.value[personId].files = {};
    if (!responses.value[personId].files[tIdx]) {
      responses.value[personId].files[tIdx] = Array.isArray(
        topics.value[tIdx]?.indicators
      )
        ? new Array(topics.value[tIdx].indicators.length).fill(null)
        : null;
    }

    // if child index provided -> ensure cell is array and set child
    if (
      typeof cidx === "number" &&
      Array.isArray(responses.value[personId].files[tIdx])
    ) {
      if (!Array.isArray(responses.value[personId].files[tIdx][iidx])) {
        responses.value[personId].files[tIdx][iidx] = new Array(
          topics.value[tIdx]?.indicators?.[iidx]?.children?.length || 0
        ).fill(null);
      }
      responses.value[personId].files[tIdx][iidx][cidx] = {
        name: file.name,
        mime: file.type,
        size: file.size,
        content: base64,
        topic_id: topics.value[tIdx]?.id || null,
        indicator_index: `${iidx}.${cidx}`,
      };
    } else if (Array.isArray(responses.value[personId].files[tIdx])) {
      // parent-level indicator slot
      responses.value[personId].files[tIdx][iidx] = {
        name: file.name,
        mime: file.type,
        size: file.size,
        content: base64,
        topic_id: topics.value[tIdx]?.id || null,
        indicator_index: iidx,
      };
    } else {
      // topic-level file slot
      responses.value[personId].files[tIdx] = {
        name: file.name,
        mime: file.type,
        size: file.size,
        content: base64,
        topic_id: topics.value[tIdx]?.id || null,
        indicator_index: iidx,
      };
    }

    // clear any previous error
    personErrors.value[personId] = "";
    // reset the input so same file can be re-selected later
    event.target.value = "";
  } catch (e) {
    console.error("onAttachFile error", e);
    personErrors.value[personId] = "เกิดข้อผิดพลาดขณะแนบไฟล์";
  }
}

function onRemoveFile(personId, tIdx, iidx, cidx) {
  if (!responses.value[personId] || !responses.value[personId].files) return;
  if (Array.isArray(responses.value[personId].files[tIdx])) {
    if (typeof cidx === "number") {
      if (Array.isArray(responses.value[personId].files[tIdx][iidx])) {
        responses.value[personId].files[tIdx][iidx][cidx] = null;
      }
    } else {
      responses.value[personId].files[tIdx][iidx] = null;
    }
  } else {
    responses.value[personId].files[tIdx] = null;
  }
}

// Attach a signature image (PNG / JPG) to a person's response
async function onAttachSignature(personId, event) {
  try {
    const file = event?.target?.files?.[0];
    if (!file) return;

    // only allow PNG/JPEG
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      personErrors.value[personId] = "รองรับรูป PNG หรือ JPG เท่านั้น";
      event.target.value = "";
      return;
    }

    if (file.size && file.size > MAX_SIGNATURE_BYTES) {
      personErrors.value[personId] = `ขนาดรูปต้องไม่เกิน ${MAX_SIGNATURE_MB}MB`;
      event.target.value = "";
      return;
    }

    initResponseFor(personId);

    const base64 = await readFileAsBase64(file);

    responses.value[personId].signature = {
      name: file.name,
      mime: file.type,
      size: file.size,
      content: base64,
    };

    personErrors.value[personId] = "";
    // reset input value so the same file can be reselected later
    event.target.value = "";
  } catch (e) {
    console.error("onAttachSignature error", e);
    personErrors.value[personId] = "เกิดข้อผิดพลาดขณะแนบลายเซ็น";
  }
}

function onRemoveSignature(personId) {
  if (!responses.value[personId]) return;
  if (responses.value[personId].signature)
    responses.value[personId].signature = null;
}

// Cancel a saved signature (delete server-side file if it exists)
async function cancelSavedSignature(personId) {
  try {
    const sig = responses.value[personId]?.signature;

    // server side delete flow (assumes caller already confirmed)
    deletingSignature.value[personId] = true;

    // call server to delete the whole saved response (so director can re-evaluate)
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/evaluation-response?evaluationId=${encodeURIComponent(personId)}`, {
      method: 'DELETE',
      headers: { Authorization: token ? `Bearer ${token}` : '' }
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      personErrors.value[personId] = data?.error || 'ไม่สามารถยกเลิกการลงนามได้';
      deletingSignature.value[personId] = false;
      return;
    }

    // success: clear saved state & reset client response so director can re-evaluate
    try {
      // mark as not evaluated
      myEvaluations.value[personId] = false;
      // reset response for person (scores/comment/files/signature)
      responses.value[personId] = { scores: {}, comment: '', files: {} };
      initResponseFor(personId);
      // scroll to the left panel so user can re-evaluate immediately
      scrollToPerson(personId);
      personErrors.value[personId] = '';
    } catch (e) {
      console.error('reset after delete response failed', e);
    }

    deletingSignature.value[personId] = false;
  } catch (e) {
    console.error('cancelSavedSignature error', e);
    personErrors.value[personId] = 'เกิดข้อผิดพลาดขณียกเลิกลายเซ็น';
    deletingSignature.value[personId] = false;
  }
}

// Open confirm modal for cancelling a signature / saved response
function openCancelSignature(personId) {
  const sig = responses.value[personId]?.signature;

  // nothing to do — no signature and not already saved
  if (!sig && !myEvaluations.value[personId]) {
    personErrors.value[personId] = 'ไม่มีลายเซ็นหรือผลการบันทึกให้ยกเลิก';
    return;
  }

  cancelTargetId.value = personId;
  cancelError.value = '';

  if (sig && !sig.id) {
    // local-only signature removal
    cancelAction.value = 'local';
    cancelMessage.value = 'คุณแน่ใจหรือไม่ ต้องการลบลายเซ็นที่เพิ่งแนบ (ยังไม่ได้บันทึก)?';
  } else {
    // server-side: remove saved response and open for re-evaluation
    cancelAction.value = 'server';
    cancelMessage.value = 'ต้องการยกเลิกการบันทึกนี้และเปิดให้ประเมินใหม่หรือไม่?';
  }

  showCancelModal.value = true;
}

// Confirm handler for cancelling signature — invoked by ConfirmModal
async function confirmCancelSavedSignature() {
  if (!cancelTargetId.value) return;
  const personId = cancelTargetId.value;

  // local-only: just remove attached signature object
  if (cancelAction.value === 'local') {
    try {
      responses.value[personId].signature = null;
      personErrors.value[personId] = '';
    } catch (e) {
      console.error('local remove signature error', e);
      cancelError.value = 'เกิดข้อผิดพลาดขณอลบลายเซ็น';
      return;
    } finally {
      showCancelModal.value = false;
      cancelTargetId.value = null;
    }
    return;
  }

  // server-side deletion: reuse cancelSavedSignature logic (which now performs server delete)
  try {
    await cancelSavedSignature(personId);
    // close modal when done
    showCancelModal.value = false;
    cancelTargetId.value = null;
    cancelAction.value = '';
  } catch (e) {
    console.error('confirmCancelSavedSignature error', e);
    cancelError.value = 'เกิดข้อผิดพลาดขณียกเลิกลายเซ็น';
  }
}

// Toggle expand/collapse for saved person details in right panel
function toggleSaved(personId) {
  expandedSaved.value[personId] = !expandedSaved.value[personId];
}

// scroll to the person's main card on the left and briefly highlight it
function scrollToPerson(personId) {
  try {
    const el = document.getElementById(`person-${personId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    // brief highlight
    el.classList.add("ring-4", "ring-yellow-300");
    setTimeout(() => el.classList.remove("ring-4", "ring-yellow-300"), 2500);
  } catch (e) {
    console.error("scrollToPerson error", e);
  }
}

// flatten saved files for a saved response (responses.value[personId].files)
function listSavedFiles(personId) {
  try {
    const files = [];
    if (!responses.value[personId] || !responses.value[personId].files)
      return files;
    const filesObj = responses.value[personId].files;
    for (const tIdxStr of Object.keys(filesObj)) {
      const tIdx = Number(tIdxStr);
      const slot = filesObj[tIdx];
      if (Array.isArray(slot)) {
        for (let i = 0; i < slot.length; i++) {
          const cell = slot[i];
          if (Array.isArray(cell)) {
            for (let j = 0; j < cell.length; j++) {
              const f = cell[j];
              if (!f) continue;
              files.push({
                ...f,
                topic_index: tIdx,
                indicator_index: `${i}.${j}`,
              });
            }
          } else if (cell) {
            files.push({
              ...cell,
              topic_index: tIdx,
              indicator_index: String(i),
            });
          }
        }
      } else if (slot && slot.content) {
        files.push({ ...slot, topic_index: tIdx, indicator_index: null });
      } else if (slot && slot.id) {
        // topic-level meta (from saved response load) that isn't a file content object
        files.push({ ...slot, topic_index: tIdx, indicator_index: null });
      }
    }
    return files;
  } catch (e) {
    console.error("listSavedFiles error", e);
    return [];
  }
}

// (merged) signature is added into the flattened files list above

// Preview a saved file (either a server-stored file id OR a locally stored base64 chunk)
function previewResponseFile(file) {
  try {
    if (!file) return;
    if (file.id) {
      // file saved on server — use existing helper
      downloadAttachment(file.id, file.name || file.filename);
      return;
    }

    // if the file includes base64 content (e.g., just-saved or local cache)
    const base64 = file.content || file.base64 || file.data;
    if (!base64) return;
    const bstr = atob(base64);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    const blob = new Blob([u8arr], {
      type: file.mime || file.type || "application/pdf",
    });
    const url = URL.createObjectURL(blob);

    const win = window.open(url, "_blank");
    if (win) {
      win.focus();
      setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name || file.filename || "file.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  } catch (e) {
    console.error("previewResponseFile error", e);
  }
}

// ========================================
// LIFECYCLE HOOKS
// ========================================

/**
 * เมื่อหน้าเพจโหลด:
 * 1. ดึงข้อมูลช่วงเวลา
 * 2. ดึงข้อมูลผู้ใช้
 * 3. ดึงรายชื่อคนที่ต้องประเมิน
 * 4. ดึงหัวข้อการประเมิน
 * 5. ดึงข้อมูลคะแนน
 * 6. อัปเดตเวลาปัจจุบันทุก 30 วินาที
 */
onMounted(async () => {
  isLoading.value = true;
  await fetchEvalTime();
  await fetchCurrentUser();
  await fetchAllEvaluations();
  await fetchTopics();
  await fetchScores();
  isLoading.value = false;

  // อัปเดตเวลาปัจจุบันทุก 30 วินาที (ตรวจสอบว่าอยู่ในช่วงประเมินหรือไม่)
  if (process.client) {
    setInterval(() => {
      now.value = new Date();
    }, 30000);
  }
});
</script>
