import Swal from "sweetalert2";

export const profileUrl = (bioId) => `${window.location.origin}/biodata/${bioId}`;

// Shares the link to a profile: the native share sheet where there is one,
// otherwise the clipboard, otherwise a dialog to copy from by hand. Only the
// public biodata number is shared, never the member's name or details.
export async function shareProfile(bioId) {
  const url = profileUrl(bioId);

  if (navigator.share) {
    try {
      await navigator.share({ title: `Biodata KMM-${bioId} | Kairali Match Makers`, url });
      return;
    } catch (error) {
      if (error?.name === "AbortError") return; // closed the share sheet
      // Blocked by a permission or policy: fall through to copying the link.
    }
  }

  try {
    // `navigator.clipboard` does not exist on non-HTTPS pages; that throws too.
    await navigator.clipboard.writeText(url);
    Swal.fire({ title: "Link copied!", text: url, icon: "success", timer: 2000, showConfirmButton: false });
  } catch {
    Swal.fire({
      title: "Copy this link to share",
      input: "text",
      inputValue: url,
      inputAttributes: { readonly: "true", "aria-label": "Profile link" },
      confirmButtonColor: "#7A1F2B",
    });
  }
}
