<template>
  <navbar @navbutton="router.push('/dashboard')" />
  <div class="flex gap-4 px-10 py-10">

    <button type="button" class="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg" @click="openTimeModal">
      กำหนดช่วงเวลา
    </button>

    <div v-show="showTimeModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
      <div class="bg-white rounded-lg shadow-2xl p-6 w-96">
        <h2 class="text-2xl font-bold mb-4 text-center">กำหนดช่วงเวลา</h2>
        <form @submit.prevent="submitTime">
          <div class="mb-2 text-gray-700 text-sm" v-if="lastEvalTime.start && lastEvalTime.end">
            <div>ช่วงเวลาเดิม: <span class="font-bold">{{ new Date(lastEvalTime.start).toLocaleString() }}</span> ถึง
              <span class="font-bold">{{ new Date(lastEvalTime.end).toLocaleString() }}</span>
            </div>
          </div>
          <label for="text">ช่วงเวลาเปิด</label>
          <input type="datetime-local" placeholder="ช่วงเวลาเปิด"
            class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4" v-model="timeForm.start"></input>

          <label for="text">ช่วงเวลาปิด</label>
          <input type="datetime-local" placeholder="ช่วงเวลาปิด"
            class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4" v-model="timeForm.end"></input>
          <div class="flex gap-4 justify-center">
            <button type="button" class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg w-full"
              @click="closeTimeModal">
              ยกเลิก
            </button>
            <button type="submit" class="bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg w-full">
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>

  <div class="flex justify-center items-center">
    <div class="w-1/2 h-screen">
      <div class="px-10">

        <div class="flex flex-col">

          <!-- ส่วนหัว -->
          <div class="flex items-center gap-3 mb-4">
            <h2 class="text-2xl font-bold">หัวข้อการประเมิน</h2>
            <button type="button"
              class="flex items-center justify-center bg-green-600 text-white w-6 h-6 rounded-full shadow-lg font-bold text-[17px]"
              @click="openModal">
              +
            </button>
          </div>

          <!-- กล่องรายการ -->

          <div v-for="(t, tidx) in topics" :key="tidx" class="border rounded-lg p-3 mb-4">
            <div class="flex items-center gap-2 mb-2">
              <span class="font-bold w-6 text-right">{{ tidx + 1 }})</span>
              <input v-model="topics[tidx].topic" type="text"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100"
                placeholder="กรอกหัวข้อการประเมิน" disabled />
            </div>

            <div class="space-y-2">
              <div v-for="(ind, iidx) in topics[tidx].indicators" :key="iidx" class="mb-2">
                <div class="flex items-center gap-2">
                  <span class="font-bold w-12 text-right">{{ tidx + 1 }}.{{ iidx + 1 }}</span>
                  <input :value="ind.text" type="text"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100"
                    disabled />
                </div>
                <div v-if="Array.isArray(ind.children) && ind.children.length" class="pl-8 mt-2 space-y-2">
                  <div v-for="(c, cidx) in ind.children" :key="cidx" class="flex items-center gap-2">
                    <span class="font-bold w-12 text-right text-sm">{{ tidx + 1 }}.{{ iidx + 1 }}.{{ cidx + 1 }}</span>
                    <input :value="c.text" type="text"
                      class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100 text-sm"
                      disabled />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
      <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div class="bg-white rounded-lg shadow-2xl p-8 w-98 max-h-screen overflow-y-auto">
          <h2 class="text-2xl font-bold mb-6 text-center">
            เพิ่มหัวข้อการประเมิน
          </h2>

          <form @submit.prevent="handleSubmit">
            <div class="flex items-center gap-4">
              <button type="button" class="bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg mb-4"
                @click="addTopic" :disabled="isLocked" :class="isLocked ? 'opacity-50 cursor-not-allowed' : ''">
                เพิ่มหัวข้อใหม่
              </button>

              <button type="button" class="bg-blue-600 text-white px-8 py-2 rounded-lg shadow-lg mb-4 relative"
                @click="triggerFileInput" :disabled="isLocked" :class="isLocked ? 'opacity-50 cursor-not-allowed' : ''"
                required>
                แนบหลักฐาน
              </button>

              <button type="button" class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg mb-4 relative"
                @click="openDeleteModal">
                ลบหัวข้อทั้งหมด
              </button>

              <input ref="evidenceFileInput" type="file" accept="application/pdf" @change="onEvidenceFileChange"
                class="hidden" />
            </div>
            <div v-if="evidenceFileName" class="mb-2 text-green-700 text-sm">
              ไฟล์ที่เลือก: {{ evidenceFileName }}
            </div>

            <p class="text-sm text-red-600 mb-4">แนบหลักฐานเป็นไฟล์ (.pdf)</p>

            <!-- ส่วนหัว -->
            <div class="flex items-center gap-3 mb-4">
              <h2 class="text-1xl font-bold">หัวข้อการประเมิน</h2>
            </div>

            <!-- หัวข้อการประเมิน (dynamic list) -->
            <div class="overflow-y-auto max-h-[50vh] w-full mb-4 space-y-4">
              <template v-if="topics.length === 0">
                <div class="text-sm text-gray-500">ยังไม่มีหัวข้อ กรุณากด "เพิ่มหัวข้อใหม่"</div>
              </template>

              <div v-for="(t, tidx) in topics" :key="tidx" class="border rounded-lg p-3">
                <div class="flex items-center gap-2 mb-2">
                  <span class="font-bold w-6 text-right">{{ tidx + 1 }}.</span>
                  <input v-model="topics[tidx].topic" type="text"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    placeholder="กรอกหัวข้อการประเมิน" required />
                  <div class="pr-4">
                    <button type="button" class="bg-red-600 text-white px-3 py-2 rounded-lg shadow-lg"
                      @click="removeTopic(tidx)">ลบ</button>
                  </div>
                </div>

                <div class="flex items-center justify-start mb-2 gap-3">
                  <h3 class="font-bold">ตัวชี้วัด</h3>
                  <button type="button"
                    class="flex items-center justify-center bg-green-600 text-white w-6 h-6 rounded-full shadow-lg font-bold text-[17px]"
                    @click="addIndicator(tidx)">+</button>
                </div>

                <div class="space-y-2">
                  <div v-for="(ind, iidx) in topics[tidx].indicators" :key="iidx" class="space-y-2">
                    <div class="flex items-center gap-2">
                      <button type="button"
                        class="flex items-center justify-center bg-green-600 text-white w-9 h-6 rounded-full shadow-lg font-bold text-[17px]"
                        @click="addIndicator(tidx, iidx)">+
                      </button>
                      <span class="font-bold w-12 text-right">{{ tidx + 1 }}.{{ iidx + 1 }}</span>
                      <input v-model="topics[tidx].indicators[iidx].text" type="text"
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        placeholder="กรอกตัวชี้วัด" required />
                      <div class="pr-4">
                        <button type="button" class="bg-red-600 text-white px-3 py-2 rounded-lg shadow-lg"
                          @click="removeIndicator(tidx, iidx)">ลบ</button>
                      </div>
                    </div>

                    <div v-if="Array.isArray(ind.children) && ind.children.length" class="pl-12 space-y-2">
                      <div v-for="(child, cidx) in ind.children" :key="cidx" class="flex items-center gap-2">
                        <span class="font-bold w-12 text-right">{{ tidx + 1 }}.{{ iidx + 1 }}.{{ cidx + 1 }}</span>
                        <input v-model="topics[tidx].indicators[iidx].children[cidx].text" type="text"
                          class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          placeholder="กรอกตัวชี้วัดย่อย" required />
                        <div class="pr-4">
                          <button type="button" class="bg-red-600 text-white px-3 py-2 rounded-lg shadow-lg"
                            @click="removeIndicator(tidx, iidx, cidx)">ลบ</button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <template v-if="topics[tidx].indicators.length === 0">
                    <div class="text-sm text-gray-500">ยังไม่มีตัวชี้วัด กรุณากด + เพื่อเพิ่ม</div>
                  </template>
                </div>
              </div>
            </div>

            <div class="flex gap-4 justify-center border-t mt-4 pt-4">
              <button type="button" class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg w-full"
                @click="closeModal">
                ยกเลิก
              </button>
              <button type="submit" :disabled="!evidenceFile"
                :class="!evidenceFile ? 'opacity-50 cursor-not-allowed' : ''"
                class="bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg w-full ">
                บันทึก
              </button>
            </div>
          </form>
        </div>
      </div>
      <div class="px-10">
        <!-- ส่วนหัว -->
        <div class="flex items-center gap-3 mb-4 mt-10">
          <h2 class="text-2xl font-bold">กำหนดคะแนน</h2>
          <button type="button"
            class="flex items-center justify-center bg-green-600 text-white w-6 h-6 rounded-full shadow-lg font-bold text-[17px]"
            @click="openScoreModal">
            +
          </button>
        </div>
        <div class="space-y-2">
          <div v-for="(s, idx) in scores" :key="idx" class="flex items-center gap-2">
            <input type="text"
              class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100"
              :value="`${idx + 1}. ${s.label}`" disabled />

            <input type="text"
              class="w-14 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100 justify-center text-center"
              :value="`${s.value}`" disabled />
          </div>
        </div>
      </div>
    </div>
    <div v-if="showScoreModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
      <div class="bg-white rounded-lg shadow-2xl p-6 w-[450px]">
        <h2 class="text-2xl font-bold mb-4 text-center">กำหนดคะแนน</h2>

        <form @submit.prevent="submitScores">
          <div class="w-full mb-4 space-y-3">

            <!-- หัวตาราง -->
            <div class="grid grid-cols-[auto_1fr_60px] gap-4 px-2 mb-1 font-bold">
              <span></span>
              <label class="mt-auto px-2">เกณฑ์</label>
              <label class="text-center">น้ำหนักคะแนน</label>
            </div>

            <!-- รายการ -->
            <div v-for="(s, idx) in scores" :key="idx" class="grid grid-cols-[auto_1fr_60px] gap-4 items-center">
              <span class="font-bold text-right">{{ idx + 1 }}.</span>

              <input v-model="s.label" type="text" class="px-3 py-2 border border-gray-300 rounded-lg
             focus:outline-none focus:ring-2 focus:ring-black" placeholder="คำอธิบายระดับ" required />

              <input v-model.number="s.value" type="text" class="px-3 py-2 border border-gray-300 rounded-lg text-center
             focus:outline-none focus:ring-2 focus:ring-black" placeholder="คะแนน" disabled />
            </div>

          </div>


          <div class="flex gap-4 justify-center mt-4 pt-4">
            <button type="button" class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg w-full"
              @click="closeScoreModal">
              ยกเลิก
            </button>

            <button type="submit" class="bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg w-full">
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>



    <div class="w-1/2 h-screen">
      <div class="px-10">
        <!-- ส่วนหัว -->
        <div class="flex items-center gap-3 mb-4">
          <h2 class="text-2xl font-bold">ข้อมูลกรรมการ</h2>
          <button type="button"
            class="flex items-center justify-center bg-green-600 text-white w-6 h-6 rounded-full shadow-lg font-bold text-[17px]"
            @click="openDirectorModal">
            +
          </button>
        </div>
        <div class="space-y-2">
          <div v-if="directors.length === 0" class="text-sm text-gray-500">ยังไม่มีกรรมการ</div>
          <ul v-else class="space-y-2">
            <li v-for="(d, idx) in directors" :key="d.id">
              <div class="flex items-center gap-2">
                <input type="text" :value="`${idx + 1}.` + d.firstname + ' ' + d.lastname"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-100"
                  disabled />
                <button class="inline-flex items-center gap-2 bg-red-600 text-white px-3 py-2 rounded-lg shadow-lg"
                  @click="openDeleteDirectorModal(d.id)">
                  ลบ
                </button>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <div class="px-10">
        <h2 class="text-2xl font-bold mb-4 mt-10">ยื่นคำร้องการประเมิน</h2>
        <div v-if="evaluationRequests.length === 0" class="text-gray-500 text-sm">ไม่มีคำร้องการประเมิน</div>
        <div v-else class="space-y-3">
          <div v-for="req in evaluationRequests" :key="req.id" class="border border-gray-300 rounded-lg p-4 bg-gray-50">
            <div class="flex items-start gap-4">
              <div class="flex-1">
                <div class="font-bold text-lg text-gray-800">{{ req.userName }}</div>
                <div class="text-sm text-gray-600 mt-1">
                  <span>วันที่ยื่น: </span>
                  <span class="font-semibold">{{ new Date(req.created_at).toLocaleString('th-TH') }}</span>
                </div>
                <div class="text-sm text-gray-600 mt-1">
                  <span>สถานะ: </span>
                  <span class="inline-block bg-yellow-200 text-yellow-900 px-2 py-1 rounded text-xs font-semibold">{{
                    req.status === 'pending' ? 'รอการยืนยัน' : req.status }}</span>
                </div>
              </div>
              <div class="flex flex-col items-end gap-2">
                <button @click="openApproveModal(req)"
                  class="bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-green-700 transition-colors whitespace-nowrap w-full">
                  ยืนยัน
                </button>

                <button @click="openDeleteRequestModal(req.id)"
                  class="bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-red-700 transition-colors whitespace-nowrap w-full">
                  ลบ
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <!-- กิริยาผู้อำนวยการ -->
  <!-- โมดอลยืนยันที่ใช้ซ้ำได้ -->
  <confirmmodal v-model="showDeleteModal" title="ยืนยันการลบ"
    message="ต้องการลบหัวข้อทั้งหมดใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้" :error="deleteError"
    confirmText="ยืนยัน" cancelText="ยกเลิก" @confirm="confirmDelete" />

  <confirmmodal v-model="showDeleteDirectorModal" title="ยืนยันการลบกรรมการ"
    message="ต้องการลบกรรมการใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้" :error="deleteDirectorError"
    confirmText="ยืนยัน" cancelText="ยกเลิก" @confirm="confirmDeleteDirector" />

  <!-- โหมดการอนุมัติ -->
  <confirmmodal v-model="showApproveModal" title="ยืนยันการประเมิน"
    :message="`ยืนยันการประเมินของ ${approveTargetReq?.userName || ''}?`" :error="approveError" confirmText="ยืนยัน"
    cancelText="ยกเลิก" @confirm="confirmApproveRequest" />

  <confirmmodal v-model="showDeleteRequestModal" title="ยืนยันการลบคำร้องการประเมิน"
    message="ต้องการลบคำร้องการประเมินใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้" :error="deleteRequestError"
    confirmText="ยืนยัน" cancelText="ยกเลิก" @confirm="confirmDeleteRequest" />

  <div v-if="showDirectorModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
    <div class="bg-white rounded-lg shadow-2xl p-6 w-96">
      <h2 class="text-2xl font-bold mb-4 text-center">เพิ่มข้อมูลกรรมการ</h2>
      <form @submit.prevent="submitDirector">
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
              ref="directorFileInput"
              type="file"
              accept="image/jpeg,image/png"
              @change="onFileChange"
              class="absolute inset-0 opacity-0 cursor-pointer"
            />
          </div>
          </div>
          <p v-if="directorErrors.image" class="text-red-600 text-sm mb-2">{{ directorErrors.image }}</p>
        <div class="flex flex-row gap-4"></div>
        <label for="text">ชื่อ</label>
        <input type="text" placeholder="ชื่อ" class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4"
          v-model="directorForm.firstname"></input>
        <label for="text">นามสกุล</label>
        <input type="text" placeholder="นามสกุล" class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4"
          v-model="directorForm.lastname"></input>
        <label class="font-medium">แผนก</label>
        <input v-model="directorForm.department" type="text" placeholder="แผนก"
          class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4" />
        <label for="text">เลขบัตรประชาชน</label>
        <input type="text" inputmode="numeric" pattern="[0-9]*" placeholder="เลขบัตรประชาชน" class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4"
          maxlength="13" v-model="directorForm.idcard" />
        <label for="text">อีเมล</label>
        <input type="email" placeholder="อีเมล" class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4"
          v-model="directorForm.email" />
        <p v-if="directorErrors.email" class="text-red-600 text-sm mb-2">{{ directorErrors.email }}</p>
        <label for="text">รหัสผ่าน</label>
        <input type="password" placeholder="รหัสผ่าน 6 หลัก"
          class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4" minlength="6"
          v-model="directorForm.password"></input>
        <label for="text">ยืนยันรหัสผ่าน</label>
        <input type="password" placeholder="รหัสผ่าน 6 หลัก"
          class="w-80 px-3 py-2 border border-gray-300 rounded-lg mb-4" minlength="6"
          v-model="directorForm.passwordConfirm"></input>
          <p v-if="msg" class="text-green-600">{{ msg }}</p>
          <p v-if="err" class="text-red-600 mb-4">{{ err }}</p>
        <div class="flex gap-4 justify-center">
          <button type="button" class="bg-red-600 text-white px-8 py-2 rounded-lg shadow-lg w-full "
            @click="closeDirectorModal" :disabled="isSubmitting"
            :class="isSubmitting ? 'opacity-50 cursor-not-allowed' : ''">
            ยกเลิก
          </button>
          <button type="submit" :disabled="isSubmitting" :class="[isSubmitting ? 'opacity-50 cursor-not-allowed' : '', 'bg-green-600 text-white px-8 py-2 rounded-lg shadow-lg w-full']">
            บันทึก
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import navbar from '../../components/navbar.vue';
import ConfirmModal from '../../components/confirmmodal.vue';

// ========== สถานะทั่วไป ==========
const router = useRouter();
const user = ref({ id: null, firstname: "", lastname: "" });
const msg = ref("");
const err = ref("");

// ========== ข้อมูลหัวข้อการประเมิน ==========
const topics = ref([]);
const showModal = ref(false);
const evidenceFileInput = ref(null);
const evidenceFile = ref(null);
const evidenceFileName = ref("");
const showDeleteModal = ref(false);
const deleteError = ref('');
const isLocked = computed(() => topics.value.some((t) => t.id));

// ========== ข้อมูลกรรมการ ==========
const directors = ref([]);
const showDirectorModal = ref(false);
const directorFileInput = ref(null);
const directorImageFile = ref(null);
const imagePreview = ref(null);
const directorForm = ref({ firstname: '', lastname: '', department: '', idcard: '', email: '', password: '', passwordConfirm: '' });
const showDeleteDirectorModal = ref(false);
const deleteDirectorTargetId = ref(null);
const deleteDirectorError = ref('');
const isSubmitting = ref(false);
const directorErrors = ref({ email: '', firstname: '', lastname: '', image: '' });

// ========== ข้อมูลคะแนน ==========
const showScoreModal = ref(false);
const scores = ref([
  { value: 1, label: "" },
  { value: 2, label: "" },
  { value: 3, label: "" },
  { value: 4, label: "" },
]);

// ========== ข้อมูลคำร้องประเมิน ==========
const evaluationRequests = ref([]);
const showApproveModal = ref(false);
const approveTargetReq = ref(null);
const approveError = ref('');
const showDeleteRequestModal = ref(false);
const deleteRequestId = ref(null);
const deleteRequestError = ref('');

// ========== ข้อมูลช่วงเวลา ==========
const showTimeModal = ref(false);
const timeForm = ref({ start: '', end: '' });
const lastEvalTime = ref({ start: '', end: '' });

// ========== เครื่องมือสำเร็จรูป ==========
/** อ่านไฟล์เป็น Base64 */
const readFileAsBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
  reader.onload = () => {
    const result = reader.result || '';
    const [, base64] = result.split(',');
    resolve(base64 || result);
  };
  reader.readAsDataURL(file);
});

/** ทริกเกอร์การคลิกเลือกไฟล์ PDF */
function triggerFileInput() {
  evidenceFileInput.value?.click();
}

/** จัดการการเลือกไฟล์ PDF หลักฐาน */
function onEvidenceFileChange(e) {
  const file = e?.target?.files?.[0];
  if (file?.type === 'application/pdf') {
    evidenceFile.value = file;
    evidenceFileName.value = file.name;
  } else {
    evidenceFile.value = null;
    evidenceFileName.value = '';
  }
}

/** จัดการการเลือกรูปโปรไฟล์กรรมการ (PNG/JPG, ≤2MB) */
function onFileChange(e) {
  const file = e?.target?.files?.[0];
  if (!file) return;

  const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];
  const MAX_SIZE = 2 * 1024 * 1024; // 2MB

  if (!ALLOWED_TYPES.includes(file.type)) {
    err.value = 'รองรับรูป PNG หรือ JPG เท่านั้น';
    e.target.value = '';
    return;
  }

  if (file.size > MAX_SIZE) {
    err.value = 'ขนาดรูปต้องไม่เกิน 2MB';
    e.target.value = '';
    return;
  }

  try {
    if (imagePreview.value?.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value);
  } catch (e) {}

  imagePreview.value = URL.createObjectURL(file);
  directorImageFile.value = file;
  err.value = '';
}

// ========== ฟังก์ชันอรรถประโยชน์: จัดรูปแบบตัวชี้วัด ==========
/** ปรับโครงสร้างตัวชี้วัดให้เป็นรูป { text, children } เพื่อสนับสนุนรายการลงลึก */
const normalizeIndicators = (inds) => {
  if (!Array.isArray(inds)) return [];
  return inds.map((it) => {
    if (typeof it === 'string') return { text: it, children: [] };
    if (it && typeof it === 'object') {
      return {
        text: it.text || it.label || String(it || ''),
        children: Array.isArray(it.children) ? normalizeIndicators(it.children) : (Array.isArray(it.indicators) ? normalizeIndicators(it.indicators) : []),
      };
    }
    return { text: String(it || ''), children: [] };
  });
};

// ========== ฟังก์ชันหัวข้อการประเมิน ==========
/** ดึงหัวข้อการประเมินทั้งหมด */
async function fetchTopics() {
  try {
    const res = await fetch("/api/evaluation-topic");
    const data = await res.json();
    topics.value = data.map((t) => ({
      id: t.id,
      topic: t.topic,
      ref: t.ref || "",
      indicators: normalizeIndicators(t.indicators),
    }));
  } catch {
    err.value = "โหลดหัวข้อไม่สำเร็จ";
  }
}

/** เพิ่มหัวข้อใหม่ */
function addTopic() {
  topics.value.push({ id: null, topic: "", indicators: [] });
}

/** เพิ่มตัวชี้วัด (ระดับบนหรือลงลึก) */
function addIndicator(topicIdx, parentIdx = null) {
  if (!topics.value[topicIdx]) return;
  if (parentIdx === null || parentIdx === undefined) {
    topics.value[topicIdx].indicators.push({ text: '', children: [] });
  } else {
    const parent = topics.value[topicIdx].indicators[parentIdx];
    if (parent) {
      if (!Array.isArray(parent.children)) parent.children = [];
      parent.children.push({ text: '' });
    }
  }
}

/** ลบตัวชี้วัด */
function removeIndicator(topicIdx, indIdx, childIdx = null) {
  if (!topics.value[topicIdx]) return;
  if (childIdx === null || childIdx === undefined) {
    topics.value[topicIdx].indicators.splice(indIdx, 1);
  } else {
    const parent = topics.value[topicIdx].indicators[indIdx];
    if (parent?.children) parent.children.splice(childIdx, 1);
  }
}

/** เปิด Modal หัวข้อ */
function openModal() {
  showModal.value = true;
  fetchTopics();
}

/** ปิด Modal หัวข้อ */
function closeModal() {
  showModal.value = false;
}

/** ลบหัวข้อเดี่ยวจากเซิร์ฟเวอร์ */
async function removeTopic(idx) {
  const topic = topics.value[idx];
  if (topic.id) {
    try {
      await fetch("/api/evaluation-topic", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: topic.id }),
      });
    } catch {
      err.value = "ลบหัวข้อไม่สำเร็จ";
      return;
    }
  }
  topics.value.splice(idx, 1);
}

/** บันทึกหัวข้อทั้งหมด (เพิ่มใหม่หรือแก้ไข) */
async function saveTopics() {
  msg.value = '';
  err.value = '';
  for (const t of topics.value) {
    if (!t.topic.trim()) continue;
    try {
      const method = !t.id ? 'POST' : 'PUT';
      const payload = !t.id && evidenceFile?.value
        ? { topic: t.topic, indicators: t.indicators || [] }
        : { id: t.id, topic: t.topic, indicators: t.indicators || [] };

      const res = await fetch("/api/evaluation-topic", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!t.id) t.id = data.id;
    } catch (e) {
      console.error("saveTopics error", e);
      err.value = "บันทึกไม่สำเร็จ";
      return false;
    }
  }
  msg.value = "บันทึกสำเร็จ";
  fetchTopics();
  return true;
}

/** ส่งข้อมูลหัวข้อ (ตรวจสอบหลักฐาน) */
async function handleSubmit() {
  if (!evidenceFile?.value) {
    err.value = "กรุณาแนบไฟล์หลักฐาน (PDF) ก่อนบันทึก";
    return;
  }
  if (await saveTopics()) {
    await fetchTopics();
    closeModal();
  }
}

/** เปิด Modal ลบหัวข้อทั้งหมด */
function openDeleteModal() {
  deleteError.value = '';
  showDeleteModal.value = true;
}

/** ปิด Modal ลบหัวข้อทั้งหมด */
function closeDeleteModal() {
  showDeleteModal.value = false;
  deleteError.value = '';
}

/** ยืนยันลบหัวข้อทั้งหมด */
async function confirmDelete() {
  msg.value = '';
  err.value = '';
  deleteError.value = '';
  for (const t of topics.value) {
    if (t.id) {
      try {
        await fetch("/api/evaluation-topic", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: t.id }),
        });
      } catch (e) {
        console.warn("ไม่สามารถลบหัวข้อ", t.id, e);
        deleteError.value = 'เกิดข้อผิดพลาดขณะลบหัวข้อบางรายการ';
      }
    }
  }
  if (!deleteError.value) {
    topics.value = [];
    evidenceFile.value = null;
    evidenceFileName.value = '';
    msg.value = "ลบหัวข้อทั้งหมดเรียบร้อย";
    closeDeleteModal();
  } else {
    msg.value = '';
  }
}

// ========== ฟังก์ชันคะแนน ==========
/** ดึงข้อมูลคะแนน */
async function fetchScores() {
  try {
    const res = await fetch('/api/evaluation-scores');
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data) && data.length) {
      scores.value = data.map(s => ({ value: Number(s.value), label: s.label }));
    }
  } catch (e) {
    console.error('fetchScores error', e);
  }
}

/** เปิด Modal คะแนน */
function openScoreModal() {
  showScoreModal.value = true;
  fetchScores();
}

/** ปิด Modal คะแนน */
function closeScoreModal() {
  showScoreModal.value = false;
}

/** บันทึกคะแนน */
async function submitScores() {
  try {
    const res = await fetch('/api/evaluation-scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scores.value)
    });
    if (res.ok) {
      msg.value = 'บันทึกคะแนนเรียบร้อย';
      closeScoreModal();
    } else {
      err.value = 'ไม่สามารถบันทึกคะแนนได้';
    }
  } catch (e) {
    console.error('submitScores error', e);
    err.value = 'เกิดข้อผิดพลาดขณะบันทึก';
  }
}

// ========== ฟังก์ชันกรรมการ ==========
/** ดึงข้อมูลกรรมการทั้งหมด */
async function fetchDirectors() {
  try {
    const res = await fetch('/api/directors');
    if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูล');
    directors.value = await res.json();
  } catch (e) {
    console.error('fetchDirectors error', e);
  }
}

/** เปิด Modal เพิ่มกรรมการ */
function openDirectorModal() {
  showDirectorModal.value = true;
}

/** ปิด Modal เพิ่มกรรมการ */
function closeDirectorModal() {
  showDirectorModal.value = false;
  directorForm.value = { firstname: '', lastname: '', department: '', idcard: '', email: '', password: '', passwordConfirm: '' };
  err.value = '';
  msg.value = '';
  isSubmitting.value = false;
  directorErrors.value = { email: '', firstname: '', lastname: '', image: '' };
  try {
    if (imagePreview.value?.startsWith('blob:')) URL.revokeObjectURL(imagePreview.value);
  } catch (e) {}
  imagePreview.value = null;
  directorImageFile.value = null;
  directorFileInput.value && (directorFileInput.value.value = '');
}

/** บันทึกกรรมการ (เพิ่มหรือแก้ไข) */
async function submitDirector() {
  // basic client-side validation & sanitization
  err.value = '';
  msg.value = '';
  directorErrors.value = { email: '', firstname: '', lastname: '', image: '' };

  const first = String(directorForm.value.firstname || '').trim();
  const last = String(directorForm.value.lastname || '').trim();
  const email = String(directorForm.value.email || '').trim();
  const idcard = String(directorForm.value.idcard || '').trim();
  const dept = String(directorForm.value.department || '').trim();
  const pwd = String(directorForm.value.password || '');
  const pwdConfirm = String(directorForm.value.passwordConfirm || '');

  let hasFieldError = false;
  if (!first) { directorErrors.value.firstname = 'กรุณากรอกชื่อ'; hasFieldError = true; }
  if (!last) { directorErrors.value.lastname = 'กรุณากรอกนามสกุล'; hasFieldError = true; }
  if (!email) { directorErrors.value.email = 'กรุณากรอกอีเมล'; hasFieldError = true; }
  if (hasFieldError) {
    err.value = 'กรุณาตรวจสอบข้อมูลที่กรอก';
    return;
  }

  // require profile image
  if (!directorImageFile.value) {
    directorErrors.value.image = 'กรุณาแนบรูปโปรไฟล์';
    err.value = 'กรุณาแนบรูปโปรไฟล์';
    return;
  }

  // basic email pattern
  const emailRe = /^\S+@\S+\.\S+$/;
  if (!emailRe.test(email)) {
    err.value = 'รูปแบบอีเมลไม่ถูกต้อง';
    return;
  }

  // idcard: digits only, length 13 (if provided)
  if (idcard) {
    if (!/^\d{13}$/.test(idcard)) {
      err.value = 'เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลัก';
      return;
    }
  }

  // password: optional but if provided must meet length and match
  if (pwd) {
    if (pwd.length < 6) {
      err.value = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
      return;
    }
    if (pwd !== pwdConfirm) {
      err.value = 'รหัสผ่านและการยืนยันไม่ตรงกัน';
      return;
    }
  }

  isSubmitting.value = true;
  try {
    const payload = {
      email,
      role: 'director',
      firstname: first,
      lastname: last,
      department: dept || undefined,
      idcard: idcard || undefined,
      password: pwd || undefined,
    };

    if (directorImageFile.value) {
      payload.image = await readFileAsBase64(directorImageFile.value);
    }

    // include Authorization header if token present (admin action)
    const headers = { 'Content-Type': 'application/json' };
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/user-role', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      err.value = data?.message || data?.error || 'ไม่สามารถบันทึกได้';
      return;
    }

    msg.value = 'บันทึกกรรมการเรียบร้อย';
    await fetchDirectors();
    closeDirectorModal();
  } catch (e) {
    console.error('submitDirector error', e);
    err.value = 'เกิดข้อผิดพลาดขณะบันทึก';
  } finally {
    isSubmitting.value = false;
    // clear sensitive fields
    directorForm.value.password = '';
    directorForm.value.passwordConfirm = '';
  }
}

/** ลบกรรมการ */
async function deleteDirectorById(id) {
  if (!id) return;
  try {
    const res = await fetch(`/api/directors/${id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      err.value = (data?.error) || 'ไม่สามารถลบกรรมการได้';
      return false;
    }
    msg.value = (data?.message) || 'ลบกรรมการเรียบร้อย';
    await fetchDirectors();
    return true;
  } catch (e) {
    console.error('deleteDirectorById error', e);
    err.value = 'เกิดข้อผิดพลาดขณะลบ';
    return false;
  }
}

/** เปิด Modal ยืนยันลบกรรมการ */
function openDeleteDirectorModal(id) {
  deleteDirectorTargetId.value = id;
  deleteDirectorError.value = '';
  showDeleteDirectorModal.value = true;
}

/** ปิด Modal ยืนยันลบกรรมการ */
function closeDeleteDirectorModal() {
  showDeleteDirectorModal.value = false;
  deleteDirectorTargetId.value = null;
  deleteDirectorError.value = '';
}

/** ยืนยันลบกรรมการ */
async function confirmDeleteDirector() {
  if (!deleteDirectorTargetId.value) return;
  deleteDirectorError.value = '';
  if (await deleteDirectorById(deleteDirectorTargetId.value)) {
    closeDeleteDirectorModal();
  } else {
    deleteDirectorError.value = err.value || 'ไม่สามารถลบกรรมการได้';
  }
}

// ========== ฟังก์ชันคำร้องประเมิน ==========
/** ดึงข้อมูลคำร้องประเมินทั้งหมด */
async function fetchEvaluationRequests() {
  try {
    const res = await fetch('/api/evaluation-request');
    if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูล');
    evaluationRequests.value = await res.json() || [];
  } catch (e) {
    console.error('fetchEvaluationRequests error', e);
  }
}

/** เปิด Modal ยืนยันคำร้อง */
function openApproveModal(req) {
  approveTargetReq.value = req;
  approveError.value = '';
  showApproveModal.value = true;
}

/** ยืนยันคำร้องและลบข้อมูลการประเมิน */
async function confirmApproveRequest() {
  if (!approveTargetReq.value) return;
  approveError.value = '';
  const { id: reqId, user_id: userId } = approveTargetReq.value;

  try {
    const updateRes = await fetch('/api/evaluation-request', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: reqId, status: 'approved' })
    });
    if (!updateRes.ok) {
      approveError.value = 'ไม่สามารถอัปเดตสถานะการยืนยันได้';
      return;
    }

    const deleteRes = await fetch('/api/evaluation', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId })
    });
    if (!deleteRes.ok) {
      approveError.value = 'ไม่สามารถลบข้อมูลการประเมินได้';
      return;
    }

    showApproveModal.value = false;
    approveTargetReq.value = null;
    msg.value = 'ยืนยันการประเมินและลบข้อมูลเรียบร้อย';
    await fetchEvaluationRequests();
  } catch (e) {
    console.error('confirmApproveRequest error', e);
    approveError.value = 'เกิดข้อผิดพลาดขณะยืนยัน';
  }
}

/** เปิด Modal ยืนยันลบคำร้อง */
function openDeleteRequestModal(id) {
  deleteRequestId.value = id;
  deleteRequestError.value = '';
  showDeleteRequestModal.value = true;
}

/** ยืนยันลบคำร้อง */
async function confirmDeleteRequest() {
  if (!deleteRequestId.value) return;
  deleteRequestError.value = '';
  try {
    const res = await fetch(`/api/evaluation-request?id=${deleteRequestId.value}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      deleteRequestError.value = (data?.error) || 'ไม่สามารถลบคำร้องได้';
      return;
    }
    msg.value = (data?.message) || 'ลบคำร้องเรียบร้อย';
    showDeleteRequestModal.value = false;
    deleteRequestId.value = null;
    await fetchEvaluationRequests();
  } catch (e) {
    console.error('confirmDeleteRequest error', e);
    deleteRequestError.value = 'เกิดข้อผิดพลาดขณะลบ';
  }
}

// ========== ฟังก์ชันช่วงเวลา ==========
/** ดึงข้อมูลช่วงเวลาการประเมินล่าสุด */
async function fetchLastEvalTime() {
  try {
    const res = await fetch('/api/evaluation-time');
    const data = await res.json();
    if (data?.start && data?.end) {
      lastEvalTime.value = { start: data.start, end: data.end };
      if (!timeForm.value.start) timeForm.value.start = data.start.slice(0, 16);
      if (!timeForm.value.end) timeForm.value.end = data.end.slice(0, 16);
    }
  } catch { }
}

/** เปิด Modal กำหนดช่วงเวลา */
function openTimeModal() {
  showTimeModal.value = true;
  fetchLastEvalTime();
}

/** ปิด Modal กำหนดช่วงเวลา */
function closeTimeModal() {
  showTimeModal.value = false;
  timeForm.value = { start: '', end: '' };
}

/** บันทึกช่วงเวลา */
async function submitTime() {
  if (!timeForm.value.start || !timeForm.value.end) return;
  try {
    const res = await fetch('/api/evaluation-time', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start: timeForm.value.start, end: timeForm.value.end })
    });
    const data = await res.json();
    if (data.success) closeTimeModal();
  } catch { }
}

// ========== ฟังก์ชันผู้ใช้ ==========
/** ดึงข้อมูลผู้ใช้ปัจจุบัน */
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
  } catch (e) {
    err.value = "ไม่สามารถโหลดข้อมูลผู้ใช้ได้";
  }
}

/** ออกจากระบบ */
function logout() {
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
  } catch (e) {
    console.warn("ไม่สามารถลบข้อมูล localStorage ได้", e);
  }
  try {
    router.push("/");
  } catch (e) { }
}

// ========== Lifecycle Hooks ==========
onMounted(async () => {
  try {
    await fetchCurrentUser();
  } catch (e) {
    console.error(e);
  }
  await fetchTopics();
  await fetchDirectors();
  await fetchEvaluationRequests();
  await fetchScores();
});
</script>
