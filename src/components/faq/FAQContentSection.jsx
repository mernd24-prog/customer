import { useEffect, useMemo, useState } from "react";
import FAQAccordion from "./FAQAccordion";
import FAQSidebar from "./FAQSidebar";

export default function FAQContentSection({ faqs = [] }) {
  const topics = useMemo(
    () => [...new Set(faqs.map((faq) => faq.topic))],
    [faqs],
  );

  const [activeTopic, setActiveTopic] = useState("");

  useEffect(() => {
    if (topics.length && !topics.includes(activeTopic)) {
      setActiveTopic(topics[0]);
    }
  }, [topics, activeTopic]);

  const filteredFaqs = useMemo(
    () => faqs.filter((faq) => faq.topic === activeTopic),
    [faqs, activeTopic],
  );

  return (
    <section className="pb-4">
      <div className="mx-auto grid w-full max-w-[1495px] grid-cols-1 gap-3 lg:grid-cols-[250px_1fr] lg:gap-6">

        <FAQSidebar
          activeTopic={activeTopic}
          setActiveTopic={setActiveTopic}
          topics={topics}
        />

        <div className="min-w-0">
          <FAQAccordion faqs={filteredFaqs} />
        </div>

      </div>
    </section>
  );
}
