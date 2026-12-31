import { isLocalFile, uploadMedia, UploadEndpoint } from "../../services/uploads";

export async function resolveImageForUpload(uri: string | null, endpoint: UploadEndpoint = "/uploads/chat-content"): Promise<string | null> {
  return isLocalFile(uri) ? uploadMedia({ uri }, endpoint) : uri;
}
