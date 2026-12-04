import {
  ChevronDown,
  ChevronLeft,
  LogOut,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { HospitalLogo } from '../common/HospitalLogo';
import {
  NavItem,
  SUPERADMIN_NAV_SECTIONS,
} from '../../data/superadminNavigation';
import { SuperadminNavIcon } from './SuperadminNavIcon';

interface SuperadminSidebarProps {
  currentModule: string;
  onSelectModule: (moduleId: string) => void;
  collapsed: boolean;
  onExpandDesktop: () => void;
  isOpen: boolean;
  onCloseMobile: () => void;
  onExitSuperadmin: () => void;
  onSwitchRole?: () => void;
}

/**
 * Hospital ERP Deep Navy Superadmin Sidebar (#0c2e4b) matching Doctor Portal layout:
 * - Full-height #0c2e4b navy navigation with #08233a dark brand header
 * - Online status bar with #3a9f00 live pulse dot
 * - 44px row height, #0e4778 active highlight, #3a9f00 left indicator, tree-line connectors
 */
export const SuperadminSidebar: React.FC<SuperadminSidebarProps> = ({
  currentModule,
  onSelectModule,
  collapsed,
  onExpandDesktop,
  isOpen,
  onCloseMobile,
  onExitSuperadmin,
  onSwitchRole,
}) => {
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const toggleExpand = (itemId: string) => {
    setExpandedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Navy Sidebar Container (#0c2e4b) w-64 / w-[68px] */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-[#0c2e4b] text-[#9fb2c8] flex flex-col border-r border-[#082136] shadow-xl transition-all duration-200 ease-in-out ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-64'
        } w-64 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header (#08233a) */}
        <div
          className={`h-14 sm:h-[60px] bg-[#08233a] border-b border-[#133b5c] flex items-center shrink-0 ${
            collapsed
              ? 'lg:justify-center lg:px-2 px-4 justify-between'
              : 'px-4 justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectModule('dashboard');
              if (isOpen) onCloseMobile();
            }}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
          >
            <HospitalLogo
              size="sm"
              theme="dark"
              showText={!collapsed}
              title="Green Life Hospital"
              subtitle="Superadmin Hub"
            />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded text-[#8fa3ba] hover:text-white hover:bg-[#133758] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Bar matching Doctor Panel */}
        {!collapsed && (
          <div className="px-4 py-2 border-b border-[#0f3556] bg-[#0a2742] flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-[#3a9f00] ring-2 ring-[#3a9f00]/30 shrink-0" />
            <span className="text-slate-300 font-medium truncate">Superadmin Panel</span>
            <span className="ml-auto text-[10.5px] text-[#3a9f00] font-semibold">Online</span>
          </div>
        )}

        {/* Scrollable Navigation Sections (Hidden Scrollbar) */}
        <nav className="flex-1 overflow-y-auto py-1 text-[13.5px] scrollbar-none no-scrollbar">
          {SUPERADMIN_NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              {!collapsed && (
                <div className="px-4 pt-3 pb-1 text-[10.5px] font-semibold text-[#5a7694] tracking-wider select-none">
                  {section.title}
                </div>
              )}

              <div className="space-y-0.5">
                {section.items.map((item: NavItem) => {
                  const hasSub = Boolean(item.subItems && item.subItems.length > 0);
                  const hasActiveChild =
                    item.subItems?.some((s) => s.id === currentModule) ?? false;
                  const isSelfActive = currentModule === item.id;
                  const isExpanded =
                    !collapsed && (expandedItems[item.id] || hasActiveChild);

                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        title={collapsed ? item.title : undefined}
                        onClick={() => {
                          if (hasSub) {
                            if (collapsed) {
                              onExpandDesktop();
                              setExpandedItems((prev) => ({
                                ...prev,
                                [item.id]: true,
                              }));
                            } else {
                              toggleExpand(item.id);
                            }
                          } else {
                            onSelectModule(item.id);
                            onCloseMobile();
                          }
                        }}
                        className={`w-full h-[44px] flex items-center transition-colors duration-150 cursor-pointer group ${
                          collapsed
                            ? 'lg:justify-center lg:px-0 px-4 justify-between'
                            : 'justify-between px-4'
                        } ${
                          isSelfActive
                            ? 'bg-[#0e4778] text-white font-medium border-l-[3.5px] border-[#3a9f00] pl-[calc(1rem-3.5px)] shadow-xs'
                            : hasActiveChild
                              ? 'text-white font-medium bg-[#0e4778]/80'
                              : 'text-[#9fb2c8] hover:text-white hover:bg-[#0e4778]/60 font-normal'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <SuperadminNavIcon
                            name={item.icon}
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              isSelfActive || hasActiveChild
                                ? 'text-white'
                                : 'text-[#8fa3ba] group-hover:text-white'
                            }`}
                          />
                          {!collapsed && (
                            <span className="truncate leading-tight text-[13.5px]">
                              {item.title}
                            </span>
                          )}
                        </div>

                        {!collapsed && hasSub && (
                          <span
                            className={
                              hasActiveChild
                                ? 'text-white'
                                : 'text-[#5e7c99] group-hover:text-slate-200 transition-colors'
                            }
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronLeft className="w-3.5 h-3.5" />
                            )}
                          </span>
                        )}
                      </button>

                      {/* Navy Tree Submenu */}
                      {hasSub && isExpanded && (
                        <div className="relative pl-6 ml-4 mt-0.5 mb-0.5 space-y-0.5 before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-2 before:w-px before:bg-[#1b4166]">
                          {item.subItems?.map((sub) => {
                            const isSubActive = currentModule === sub.id;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => {
                                  onSelectModule(sub.id);
                                  onCloseMobile();
                                }}
                                className={`relative w-full text-left pl-3 pr-2 h-9 rounded text-[12.5px] flex items-center gap-2 transition-colors cursor-pointer before:content-[''] before:absolute before:-left-6 before:top-1/2 before:w-4 before:h-px before:bg-[#1b4166] ${
                                  isSubActive
                                    ? 'bg-[#0e4778] text-white font-medium border-l-2 border-[#3a9f00]'
                                    : 'text-[#8fa3ba] hover:text-white hover:bg-[#0e4778]/50 font-normal'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                    isSubActive ? 'bg-[#3a9f00]' : 'bg-[#5a7694]'
                                  }`}
                                />
                                <span className="truncate">{sub.title}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Logout Row matching Navy ERP Theme */}
        <div className="p-2 border-t border-[#0f3556] bg-[#0a2742] shrink-0">
          <button
            type="button"
            title={collapsed ? 'Logout' : undefined}
            onClick={onSwitchRole ?? onExitSuperadmin}
            className={`w-full flex items-center gap-2.5 py-2 rounded-[3px] text-xs font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer ${
              collapsed ? 'lg:justify-center lg:px-0 px-2' : 'px-3'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default SuperadminSidebar;
