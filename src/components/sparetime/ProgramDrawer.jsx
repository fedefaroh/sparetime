import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import ProgramLibrary from "@/components/sparetime/ProgramLibrary";

/**
 * Programs on small screens while a program is open: a modal drawer with the
 * same Program Library. Opening it never closes the program or touches Radio.
 * Escape, the close button and the overlay dismiss it and focus returns to
 * the Programs button; choosing another program lets that program take focus.
 */
export default function ProgramDrawer({ programs, activeId, onOpen }) {
  const [open, setOpen] = useState(false);
  const switching = useRef(false);

  const choose = (program) => {
    switching.current = program.id !== activeId;
    setOpen(false);
    onOpen(program);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="Programs" className="st-hand st-button st-button-quiet min-[900px]:hidden">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="st-drawer-overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className="st-drawer"
          onCloseAutoFocus={(event) => {
            if (switching.current) event.preventDefault();
            switching.current = false;
          }}
        >
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--st-line)] pl-4 pr-2">
            <Dialog.Title className="st-title text-[15px]">Programs</Dialog.Title>
            <Dialog.Close asChild>
              <button type="button" aria-label="Close programs" className="st-hand st-button st-button-quiet">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <ProgramLibrary programs={programs} activeId={activeId} inDrawer onOpen={choose} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}