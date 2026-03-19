package com.qnds.model;

public class UploadResponse {
    private String analysisId;
    private String message;
    private String pcapFileName;
    private String kismetFileName;
    private boolean pcapUploaded;
    private boolean kismetUploaded;

    public UploadResponse() {}

    public UploadResponse(String analysisId, String pcapFileName, String kismetFileName) {
        this.analysisId = analysisId;
        this.pcapFileName = pcapFileName;
        this.kismetFileName = kismetFileName;
        this.pcapUploaded = pcapFileName != null;
        this.kismetUploaded = kismetFileName != null;
        this.message = "Files uploaded successfully. Ready to analyze.";
    }

    public String getAnalysisId() { return analysisId; }
    public void setAnalysisId(String v) { analysisId = v; }

    public String getMessage() { return message; }
    public void setMessage(String v) { message = v; }

    public String getPcapFileName() { return pcapFileName; }
    public void setPcapFileName(String v) { pcapFileName = v; }

    public String getKismetFileName() { return kismetFileName; }
    public void setKismetFileName(String v) { kismetFileName = v; }

    public boolean isPcapUploaded() { return pcapUploaded; }
    public void setPcapUploaded(boolean v) { pcapUploaded = v; }

    public boolean isKismetUploaded() { return kismetUploaded; }
    public void setKismetUploaded(boolean v) { kismetUploaded = v; }
}
