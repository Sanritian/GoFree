"use client";

import { useRef, useTransition, type ReactNode } from "react";
import { confirmDialog } from "./confirm";
import { toast } from "./toast";

/**
 * 带确认与完成提示的表单：用于不跳转的 server action（删除、下线、保存等）。
 * action 若内部 redirect，提示不会显示，属正常。
 */
export function ActionForm({
  action,
  message,
  confirm,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  message?: string;
  confirm?: string;
  className?: string;
  children: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (confirm && !(await confirmDialog(confirm))) return;
        const fd = new FormData(form);
        startTransition(async () => {
          try {
            await action(fd);
            if (message) toast(message);
          } catch (err) {
            // server action 内 redirect() 会抛出特殊错误，交给框架处理
            if (err && typeof err === "object" && "digest" in err) throw err;
            toast("操作失败，请重试");
          }
        });
      }}
      aria-busy={pending}
    >
      {children}
    </form>
  );
}
