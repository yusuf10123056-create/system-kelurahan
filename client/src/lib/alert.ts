import Swal from "sweetalert2";

export const alertSuccess = async (message: string) => {
  return Swal.fire({
    icon: "success",
    title: "Berhasil",
    text: message,
    confirmButtonColor: "#1e3a8a",
    confirmButtonText: "OK",
  });
};

export const alertError = async (message: string) => {
  return Swal.fire({
    icon: "error",
    title: "Terjadi Kesalahan",
    text: message,
    confirmButtonColor: "#1e3a8a",
    confirmButtonText: "Tutup",
  });
};

export const alertConfirm = async (
  message: string,
  title = "Konfirmasi"
): Promise<boolean> => {
  const result = await Swal.fire({
    icon: "question",
    title,
    text: message,
    showCancelButton: true,
    confirmButtonColor: "#1e3a8a",
    cancelButtonColor: "#64748b",
    confirmButtonText: "Ya, Lanjutkan",
    cancelButtonText: "Batal",
  });
  return result.isConfirmed;
};
