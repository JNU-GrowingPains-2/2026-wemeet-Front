import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Brand from "../components/layout/Brand";
import { PRIVACY_POLICY } from "../constants/privacy";

// 이용약관. [ ] 안은 정식 운영 전에 채운다. 바꾸기 전에 법률 검토를 받는다(docs/BUSINESS_READINESS.md, 백엔드 레포).

function Article({ no, title, children }: { no: number; title: string; children: ReactNode }) {
  return (
    <section id={`article-${no}`} className="scroll-mt-6 border-t border-hairline pt-6">
      <h2 className="text-lg font-bold text-brown">
        제{no}조 ({title})
      </h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-brown/75">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  const p = PRIVACY_POLICY;
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Brand to="/intro" />
      <h1 className="mt-8 font-display text-[28px] leading-snug text-brown">이용약관</h1>
      <p className="mt-2 text-sm text-brown/55">
        이 약관은 {p.operator}(이하 “운영자”)이 제공하는 {p.serviceName} 서비스의 이용 조건을 정합니다.
      </p>

      <div className="mt-8 space-y-8">
        <Article no={1} title="서비스와 생성형 AI 고지">
          <p>
            {p.serviceName}는 보호자가 남긴 아이의 기록을 바탕으로 <strong>생성형 인공지능(AI)</strong>이 그림동화의 글과 그림,
            읽어 주기와 길잡이 캐릭터 “도토”의 목소리를 만드는 서비스입니다. 서비스에서 만든 동화와 음성은 사람이 아닌 AI가 만든
            것이며, 서비스 안에서 AI로 만들었다는 표시를 합니다.
          </p>
          <p>AI가 만든 글과 그림은 기록과 다르거나 부정확할 수 있습니다. 아이에게 읽어 주기 전에 보호자가 한 번 확인해 주세요. 쪽마다 글을 직접 고칠 수 있습니다.</p>
        </Article>

        <Article no={2} title="이용자와 아동">
          <p>
            서비스는 만 19세 이상의 보호자가 가입해 이용합니다. 만 14세 미만 아이의 정보는 보호자가 법정대리인으로서 동의한 뒤
            입력합니다. 아이가 직접 가입할 수 없습니다.
          </p>
        </Article>

        <Article no={3} title="결과물의 권리">
          <p>이용자가 쓴 기록과 올린 사진의 권리는 이용자에게 있습니다.</p>
          <p>
            AI가 만든 동화의 글과 그림은 법상 저작물로 인정되지 않을 수 있습니다. 운영자는 결과물에 대한 권리를 주장하지 않으며,
            이용자는 가족이 보는 등 개인적인 용도로 자유롭게 쓸 수 있습니다. 결과물을 판매하거나 출판하는 등 상업적으로 쓰는 경우의
            권리 문제는 이용자가 확인해야 합니다.
          </p>
          <p>
            운영자는 서비스를 제공하는 데 필요한 범위(저장, 보여 주기, 다음 동화의 재료로 쓰기)에서만 이용자의 기록과 결과물을
            이용합니다. 홍보에 쓰거나 AI 학습에 쓰려면 따로 동의를 받습니다.
          </p>
        </Article>

        <Article no={4} title="금지하는 이용">
          <p>다음과 같이 이용해서는 안 되며, 운영자는 해당 이용을 막거나 결과물과 계정을 삭제할 수 있습니다.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>법령을 어기거나, 미성년자를 성적으로 대상화하거나 해치는 내용을 만들게 하는 것</li>
            <li>보호자가 아닌 다른 사람의 아이 사진이나 개인정보를 동의 없이 넣는 것</li>
            <li>폭력·혐오·차별·괴롭힘, 사실과 다른 정보로 다른 사람을 속이거나 해치는 내용을 만들게 하는 것</li>
            <li>다른 사람의 저작물, 작가의 그림체, 기존 캐릭터를 흉내 내도록 지시하는 것</li>
            <li>AI로 만들었다는 표시를 지우고 사람이 만든 것처럼 배포하는 것</li>
            <li>서비스나 AI 모델을 자동화된 방법으로 대량 호출하거나, 보안 장치를 우회하는 것</li>
          </ul>
          <p className="text-sm text-brown/55">
            이 조항은 서비스가 쓰는 AI 모델의 라이선스(Stable Diffusion XL 의 CreativeML Open RAIL++-M 이용 제한, FLUX.2 [klein]
            의 이용 정책, 각 AI 제공사의 이용 정책)가 정한 금지 용도를 포함합니다. 라이선스 원문은 아래 제8조에서 볼 수 있습니다.
          </p>
        </Article>

        <Article no={5} title="아이의 목소리와 사진">
          <p>
            아이의 얼굴 사진은 캐릭터를 그릴 때 따로 동의한 경우에만 쓰고, 그린 직후 지웁니다. 아이의 말 대답 녹음은 보호자가 따로
            동의한 경우에만 보관하고, 목소리 복제나 AI 학습에는 쓰지 않습니다. 자세한 내용은 <Link to="/privacy" className="font-semibold text-ocean-deep underline underline-offset-2">개인정보 처리방침</Link>에 있습니다.
          </p>
        </Article>

        <Article no={6} title="유료 서비스">
          <p>[유료 전환 전에 채움: 요금과 결제 방법, 정기결제 갱신과 해지, 가격 변경 30일 전 동의, 청약철회와 환불 기준]</p>
        </Article>

        <Article no={7} title="탈퇴와 데이터 삭제">
          <p>설정 화면에서 언제든 탈퇴할 수 있습니다. 탈퇴하면 계정과 아이 정보, 기록, 사진, 동화, 캐릭터, 목소리 녹음을 바로 지웁니다.</p>
        </Article>

        <Article no={8} title="사용하는 AI 모델과 라이선스">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>글·그림·음성: OpenAI, Anthropic의 API (각 사의 이용약관과 이용 정책)</li>
            <li>
              사진 캐릭터: Stable Diffusion XL (
              <a className="underline" href="https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/blob/main/LICENSE.md" target="_blank" rel="noreferrer">
                CreativeML Open RAIL++-M
              </a>
              ), FLUX.2 [klein] base 4B (Apache-2.0), IP-Adapter (Apache-2.0), Qwen3-VL-8B-Instruct (Apache-2.0)
            </li>
          </ul>
        </Article>

        <Article no={9} title="책임과 분쟁">
          <p>[법률 검토 뒤 채움: 서비스 중단·변경, 손해배상의 범위, 관할 법원]</p>
        </Article>

        <section className="border-t border-hairline pt-6 text-sm text-brown/55">
          <p>시행일: {p.effectiveDate}</p>
          <p>문의: {p.contactEmail}</p>
        </section>
      </div>
    </div>
  );
}
