import { Suspense } from "react";
import { SettingsTop } from "@/components/nav/settings-top";
import { SettingsSide } from "@/components/settings/settings-side";
import { SettingsSideSk } from "@/components/settings/settings-side-sk";

// Settings. A phone: a list (/settings) and subpages with a back button, one column of cards.
// Desktop: title, tabs on the left edge, you at the left, one wide panel with the settings as rows (.dk-set).
// The "contents" boxes do nothing on a phone.
export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="dk-adm flex flex-col gap-[16px]">
      <SettingsTop />
      <div className="dk-grow contents">
        <div className="dk-rep-box dk-rep-left contents lg:block">
          <div className="dk-rep-grid contents">
            <div className="dk-table dk-rep-table dk-set contents">{children}</div>
            <div className="dk-rep-side hidden flex-col gap-[14px] lg:flex">
              <Suspense fallback={<SettingsSideSk />}>
                <SettingsSide />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
