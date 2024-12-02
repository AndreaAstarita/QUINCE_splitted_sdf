/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(['N/file', 'N/render', 'N/xml','N/log'], function(file, render, xml, log) {
    function onRequest(context) {
        var fileId = context.request.parameters.fileId;
        var xmlFile = file.load({
            id: fileId
        });
        log.debug({
            title: "fileId:<br>xmlFile:<br>xmlFile.fileType:",
            details: fileId+"<br>"+xmlFile+"<br>"+xmlFile.fileType
        });
        if (xmlFile.fileType !== file.Type.XMLDOC) {
            throw new Error('Il file caricato non è un file XML.');
        }
        var xmlContent = xml.Parser.fromString({
            text: xmlFile.getContents()
        });
        log.debug({
            title: "xmlContent:",
            details: xmlContent
        });
        var pdfFile = render.xmlToPdf({
            xmlString: xmlContent
        });
        
        context.response.writeFile({
            file: pdfFile,
            isInline: true
        });
    }
    
    return {
        onRequest: onRequest
    };
});
