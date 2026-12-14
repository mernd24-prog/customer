import { ArrowRight } from "lucide-react";
import DynamicButton from "../ui/button/button";
import CustomDropdown from "../ui/CustomDropdown";

export default function FAQSidebar({
  activeTopic,
  setActiveTopic,
  topics = [],
}) {
  const dropdownOptions = topics.map((topic) => ({
    label: topic,
    value: topic,
  }));

  const handleTopicSelect = (topic) => {
    setActiveTopic(topic);
  };

  return (
    <>
      {/* Mobile Help Topics Dropdown */}
      <div className="w-full lg:hidden">
        <CustomDropdown
          label="Explore Support"
          options={dropdownOptions}
          value={activeTopic}
          onChange={handleTopicSelect}
          placeholder="Select a topic"
          className="w-full"
        />
      </div>

      {/* Desktop Help Topics Sidebar */}
      <div className="hidden self-start overflow-hidden rounded-md border border-gray-200 bg-navy-soft shadow-sm lg:block">
        <div className="bg-navy p-4 font-semibold text-white">Help Topics</div>

        <div className="flex flex-col">
          {topics.map((topic, index) => {
            const active = activeTopic === topic;

            return (
              <DynamicButton
                key={topic}
                onClick={() => handleTopicSelect(topic)}
                className={`flex items-center justify-between p-4 text-left transition-colors duration-200 ${
                  active
                    ? "bg-white font-semibold text-navy"
                    : "hover:bg-gray-100"
                } ${
                  index !== topics.length - 1 ? "border-b border-gray-200" : ""
                }`}
              >
                <span>{topic}</span>
                {active && <ArrowRight size={18} />}
              </DynamicButton>
            );
          })}
        </div>
      </div>
    </>
  );
}
