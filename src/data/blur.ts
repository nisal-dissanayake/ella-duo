/** Tiny previews, shown until the full scene photo has loaded. */
const u = (d: string) => ({ backgroundImage: `url(data:image/webp;base64,${d})` });
export const BLUR = {
  weekday: u("UklGRvYAAABXRUJQVlA4IOoAAABwBQCdASogABUAPtFYpk0oJSOiMBgIAQAaCWUAtsmNAmNkjJBsdREnJ9K/IC+dauNRkVPAAP7am9oCnqvmBOmn0prJaKpgZkG2eaMsR11VpBJ45IYKVKeNoXqsFTB6f9jNMs10DCa2aLiFYid+zGtHxPUaNBYWSRIuWTBruD5l2c7WFYzweHUn4bWSdNSbpjkK3dq9uk3nEAjP9hjjnV5qWEF/4uhwwckPW5yzq1Cg/tvk+z7nsbQ0cUigAiSTzoY0Gi3pDqkdYSwphmkxP80/JIIRFxfMgg1O4USb9xAM+put+HImTWZbAAA="),
  weekend: u("UklGRtQAAABXRUJQVlA4IMgAAADQBQCdASogABUAPtFcqk4oJSQiKAqpABoJZACdMtCCv+UBpsE69bjLPP0OeEeoWAd6E3gaUEJAAP7x/XkSQ+MjuMhH+wgQduFfVLyshy9r9OoDwunn9FnEmzqLNR5TTcnrBNzTllEvcTdXcrm7g8FR54xCEVSxpCzNqT3sfvabDKmD6K9ws3iMk4+4Qegnyv0l30A8klPgg2dVLRkh0JZSth6f6hlWTTp3KcQE7wf36KmTmbuwHppxXMMwpPOa2JrJmTrLYsAAAA=="),
  finale: u("UklGRroAAABXRUJQVlA4IK4AAADQBQCdASogABIAPtFYpE0oJKMiMBgIAQAaCWUAv2shhOfWvjyWsmwJimLCIf7O2k9WhkJar8IwAP7l1I826EKaztUYR2niNOM4d3HpW3NAS696rAJZ/d404XWEBZMUroqpaFnipKv34fzc+i4SKPtZL8UWyTRIK/NIkaovO4ns8LnSlpidQrVzgWds+7/9U2E7QdigZ6CXboOmCr0vbVhiuwqQFOot23Txs0E70AA="),
};
