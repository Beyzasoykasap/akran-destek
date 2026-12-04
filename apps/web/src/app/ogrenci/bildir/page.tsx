"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Lock, MessageCircle, RefreshCw, X } from "lucide-react";
import { REPORT_TYPES, type ReportType } from "@akran/shared";
import { Btn, Card, InfoStrip, LinkBtn, OptionCard, StepProgress, WarnPanel, textareaCls } from "@/components/ds";
import { FlowBar, IconLinkBtn, StudentShell } from "@/components/student-shell";
import { post } from "@/lib/api";

const TYPE_COPY: Record<ReportType, { title: string; desc: string }> = {
  bullying: { title: "Zorbalığa maruz kaldım", desc: "Bana kötü davranıldı ya da beni dışladılar." },
  witness: { title: "Zorbalığa tanık oldum", desc: "Başkasına kötü davranıldığını gördüm." },
  help_request: { title: "Yardım istiyorum", desc: "Emin değilim, biriyle konuşmak istiyorum." },
};

const MIN = 10;

export default function ReportFlow() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [type, setType] = useState<ReportType | null>(null);
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const cancel = () => router.push("/ogrenci");

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await post("/reports", { type, description, isAnonymous, channel: "web" });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <StudentShell bare>
        <div className="mx-auto flex min-h-[70vh] max-w-[600px] flex-col justify-between gap-8">
          <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-pill bg-primary-soft text-primary">
              <Check className="h-9 w-9" strokeWidth={2.5} />
            </span>
            <h1 className="text-display text-ink">Bildirimin PDR uzmanına ulaştı.</h1>
            <p className="text-body text-ink-2">Bize güvendiğin için teşekkürler. Şimdi olacaklar:</p>
            <ol className="flex w-full flex-col gap-2 text-left">
              {["PDR uzmanı bildirimini okur.", "Gerekirse okulda destek için adım atar."].map((t, i) => (
                <li key={t} className="flex items-center gap-3 text-body text-ink">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-pill bg-primary-soft text-body font-semibold text-primary-text">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
            <InfoStrip>
              {isAnonymous ? "Adın kaydedilmedi. Bu bildirim anonim olarak gönderildi." : "PDR uzmanı seninle iletişime geçebilir. Adını yalnızca o görür."}
            </InfoStrip>
          </div>
          <LinkBtn href="/ogrenci">Ana sayfaya dön</LinkBtn>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell bare>
      <FlowBar
        left={step > 1 ? <IconLinkBtn icon={ArrowLeft} label="Geri" onClick={() => setStep((s) => (s - 1) as 1 | 2)} /> : <IconLinkBtn icon={ArrowLeft} label="Geri" onClick={cancel} />}
        right={<IconLinkBtn icon={X} label="İptal" onClick={cancel} muted />}
      >
        <StepProgress step={step} total={3} />
      </FlowBar>

      <Card className="mx-auto flex max-w-[600px] flex-col gap-6 border-line md:p-8">
        {step === 1 && (
          <>
            <div>
              <h1 className="text-display text-ink">Ne oldu?</h1>
              <p className="mt-1 text-body text-ink-2">Sana en yakın olanı seç. Doğru ya da yanlış cevap yok.</p>
            </div>
            <div role="radiogroup" className="flex flex-col gap-3">
              {REPORT_TYPES.map((t) => (
                <OptionCard key={t} selected={type === t} title={TYPE_COPY[t].title} description={TYPE_COPY[t].desc} onClick={() => setType(t)} />
              ))}
            </div>
            <Btn disabled={!type} onClick={() => setStep(2)}>
              Devam
            </Btn>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h1 className="text-display text-ink">Kısaca anlat</h1>
            </div>
            <InfoStrip icon={Lock}>Bunu sadece okulunun PDR uzmanı görür.</InfoStrip>
            <label className="flex flex-col gap-2">
              <span className="text-body font-semibold text-ink">Ne oldu?</span>
              <textarea
                className={textareaCls}
                rows={5}
                placeholder="Ne olduğunu kendi kelimelerinle yaz."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
              />
              <span className="flex justify-between text-body text-ink-2">
                <span>İsmini yazman gerekmez.</span>
                <span>{description.length < MIN ? `En az ${MIN} karakter` : `${description.length} karakter`}</span>
              </span>
            </label>
            <Btn disabled={description.trim().length < MIN} onClick={() => setStep(3)}>
              Devam
            </Btn>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h1 className="text-display text-ink">Adını vermek ister misin?</h1>
            </div>
            {error && <WarnPanel title="Bildirim gönderilemedi.">Yazdıkların silinmedi. Tekrar deneyebilirsin.</WarnPanel>}
            <div role="radiogroup" className="flex flex-col gap-3">
              <OptionCard selected={isAnonymous} title="Anonim kalayım" description="Bildirim adın olmadan gider." onClick={() => setIsAnonymous(true)} disabled={busy} />
              <OptionCard selected={!isAnonymous} title="Adımı ekleyeyim" description="PDR uzmanı seninle konuşabilir." onClick={() => setIsAnonymous(false)} disabled={busy} />
            </div>
            {isAnonymous ? (
              <InfoStrip icon={Lock}>
                Adın kaydedilmez, sadece sınıfın görünür.
                <span className="block font-normal">Sen söylemedikçe kimse kim olduğunu öğrenemez.</span>
              </InfoStrip>
            ) : (
              <InfoStrip icon={MessageCircle}>
                PDR uzmanı seninle iletişime geçebilir.
                <span className="block font-normal">Adını yalnızca PDR uzmanı görür.</span>
              </InfoStrip>
            )}
            <Btn onClick={submit} loading={busy} icon={error ? RefreshCw : undefined}>
              {busy ? "Gönderiliyor" : error ? "Tekrar dene" : "Gönder"}
            </Btn>
          </>
        )}
      </Card>
    </StudentShell>
  );
}
