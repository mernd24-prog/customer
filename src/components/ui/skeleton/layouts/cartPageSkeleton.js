const CART_ITEM_SKELETON = [
  {
    type: "col",
    className: "overflow-hidden rounded-lg border border-[#E9DFC8] bg-[#FFFEFB]",
    children: [
      {
        type: "row",
        className:
          "items-start gap-2.5 p-2.5 sm:gap-5 sm:p-5",
        children: [
          { type: "box", width: "15px", height: "15px", variant: "circle", className: "mt-1 shrink-0" },
          { type: "box", width: "88px", height: "112px", className: "shrink-0 rounded-md min-[375px]:h-[120px] min-[375px]:w-[96px] sm:h-[140px] sm:w-[115px]" },
          {
            type: "col",
            className: "min-w-0 flex-1 items-start gap-2",
            children: [
              { type: "box", width: "82%", height: "19px", className: "rounded-md sm:h-6" },
              { type: "box", width: "92px", height: "24px", className: "rounded-full" },
              {
                type: "row",
                className: "flex-wrap gap-2",
                children: [
                  { type: "box", width: "58px", height: "20px", className: "rounded-md" },
                  { type: "box", width: "55px", height: "20px", className: "rounded-md" },
                ],
              },
              { type: "box", width: "150px", height: "40px", className: "mt-1 rounded-lg" },
            ],
          },
        ],
      },
      {
        type: "grid",
        className: "grid-cols-3 border-t border-[#E9DFC8] bg-[#F8F5EF]",
        children: [
          { type: "box", width: "50px", height: "16px", className: "my-3 justify-self-center rounded-md" },
          { type: "box", width: "55px", height: "16px", className: "my-3 justify-self-center rounded-md" },
          { type: "box", width: "55px", height: "16px", className: "my-3 justify-self-center rounded-md" },
        ],
      },
    ],
  },
];

const CART_SUMMARY_SKELETON = [
  {
    type: "col",
    className: "w-full gap-0 overflow-hidden rounded-lg border border-[#EFE5D2] bg-white",
    children: [
      {
        type: "row",
        className: "w-full border-b border-[#EFE5D2] bg-[#EAD7AE] px-5 py-4",
        children: [
          { type: "box", width: "48%", height: "18px", className: "rounded-md" },
        ],
      },
      {
        type: "col",
        className: "w-full gap-0 px-5 pb-5 pt-3",
        children: [
          { type: "row", className: "h-14 justify-between border-b border-[#D5D9E2]", children: [
            { type: "box", width: "38%", height: "16px", className: "rounded-md" },
            { type: "box", width: "24%", height: "16px", className: "rounded-md" },
          ] },
          { type: "row", className: "h-14 justify-between border-b border-[#D5D9E2]", children: [
            { type: "box", width: "30%", height: "16px", className: "rounded-md" },
            { type: "box", width: "24%", height: "16px", className: "rounded-md" },
          ] },
          { type: "row", className: "h-14 justify-between border-b border-dashed border-[#D5D9E2]", children: [
            { type: "box", width: "42%", height: "16px", className: "rounded-md" },
            { type: "box", width: "24%", height: "16px", className: "rounded-md" },
          ] },
          { type: "row", className: "h-14 justify-between border-b border-[#D5D9E2]", children: [
            { type: "box", width: "38%", height: "19px", className: "rounded-md" },
            { type: "box", width: "26%", height: "19px", className: "rounded-md" },
          ] },
          { type: "box", width: "100%", height: "52px", className: "mt-4 rounded-lg" },
          { type: "box", width: "100%", height: "44px", className: "mt-6 rounded-lg" },
        ],
      },
    ],
  },
];

export const CART_PAGE_SKELETON = [
  {
    type: "col",
    className:
      "w-full items-start gap-5 lg:flex-row lg:gap-6",
    children: [
      {
        type: "col",
        className: "min-w-0 w-full flex-1 gap-4",
        children: [
          {
            type: "row",
            className:
              "min-h-[46px] w-full justify-between rounded-lg border border-[#D5D9E2] bg-white px-3 py-1.5 sm:min-h-[44px] sm:px-5",
            children: [
              { type: "box", width: "112px", height: "16px", className: "rounded-md" },
              { type: "box", width: "95px", height: "14px", className: "rounded-md" },
            ],
          },
          {
            type: "col",
            className: "min-w-0 gap-4",
            count: 4,
            children: CART_ITEM_SKELETON,
          },
          {
            type: "col",
            className: "lg:hidden",
            children: CART_SUMMARY_SKELETON,
          },
          { type: "box", width: "170px", height: "42px", className: "mt-1 self-center rounded-full" },
        ],
      },
      {
        type: "col",
        className:
          "hidden w-full shrink-0 lg:block lg:w-[350px] 2xl:w-[369px]",
        children: CART_SUMMARY_SKELETON,
      },
    ],
  },
];
