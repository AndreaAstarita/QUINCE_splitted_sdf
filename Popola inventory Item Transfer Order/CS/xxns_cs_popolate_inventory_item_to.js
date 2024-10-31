/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['N/currentRecord', 'N/https', 'N/log', 'N/record', 'N/search', 'N/ui/message', 'N/url', 'N/runtime'],
    /**
     * @param{currentRecord} currentRecord
     * @param{https} https
     * @param{log} log
     * @param{record} record
     * @param{search} search
     */

    function (currentRecord, https, log, record, search, message, urlMod, runtime) {

        //se in funzione, status = progress(tutto deve essere bloccato nel record), al completamento status o "completed" o "warning" o "error"
        function popolate_ineventory_item() {
            try {
                log.debug("1)popolate_ineventory_item");
                var scriptId = "customscriptxxns_rl_popolate_inven_item";
                var deploymentId = "customdeployxxns_rl_popolate_inven_item";
                // var rec = currentRecord.get();
                // var internal_id = rec.id
                var params;
                // var params = { "internal_id": internal_id }
                var response = backgroundProcess(scriptId, deploymentId, params);
            } catch (e) { log.debug(e.title, e.message) }
        }
        /**
        * Function to be executed after page is initialized.
        *
        * @param {Object} scriptContext
        * @param {Record} scriptContext.currentRecord - Current form record
        * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
        *
        * @since 2015.2
        */
        function pageInit(scriptContext) {
            log.debug("scriptContext", scriptContext);
        }

        /**
         * Function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @since 2015.2
         */
        function fieldChanged(scriptContext) { }

        /**
         * Function to be executed when field is slaved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         *
         * @since 2015.2
         */
        function postSourcing(scriptContext) { }

        /**
         * Function to be executed after sublist is inserted, removed, or edited.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function sublistChanged(scriptContext) { }

        /**
         * Function to be executed after line is selected.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @since 2015.2
         */
        function lineInit(scriptContext) { }

        /**
         * Validation function to be executed when field is changed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         * @param {string} scriptContext.fieldId - Field name
         * @param {number} scriptContext.lineNum - Line number. Will be undefined if not a sublist or matrix field
         * @param {number} scriptContext.columnNum - Line number. Will be undefined if not a matrix field
         *
         * @returns {boolean} Return true if field is valid
         *
         * @since 2015.2
         */
        function validateField(scriptContext) { }

        /**
         * Validation function to be executed when sublist line is committed.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateLine(scriptContext) { }

        /**
         * Validation function to be executed when sublist line is inserted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateInsert(scriptContext) { }

        /**
         * Validation function to be executed when record is deleted.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @param {string} scriptContext.sublistId - Sublist name
         *
         * @returns {boolean} Return true if sublist line is valid
         *
         * @since 2015.2
         */
        function validateDelete(scriptContext) { }

        /**
         * Validation function to be executed when record is saved.
         *
         * @param {Object} scriptContext
         * @param {Record} scriptContext.currentRecord - Current form record
         * @returns {boolean} Return true if record is valid
         *
         * @since 2015.2
         */
        function saveRecord(scriptContext) { }

        function backgroundProcess(restletScriptId, restletDeploymentId, requestBody) {
            try {
                log.debug({
                    title: 'Richiamo la RESTLET:'
                });
                //Inizializzo un response negativo
                var response = { "code": 400 };
                // try {

                // LINK RELATIVO: evita di dover fare la modifica da sandbox a produzione
                var url = urlMod.resolveScript({
                    scriptId: restletScriptId,
                    deploymentId: restletDeploymentId,
                    returnExternalUrl: false
                });

                response = https.post({
                    url: url,
                    body: requestBody
                });

                log.debug({
                    title: 'response:',
                    details: response
                });

                log.debug({
                    title: 'response.code:',
                    details: response.code
                });
                // var response = backgroundProcess(scriptId, deploymentId, params);
                if (response.code == 200) {
                    var myMsg = message.create({
                        title: 'INFORMATION',
                        message: 'A background task is started, reload the page',
                        type: message.Type.INFORMATION,
                        duration: 20000
                    });
                    myMsg.show(); // will disappear after 20s
                    setTimeout(function () {
                        window.location.reload()
                    }, 1900);
                }
                return response;
            } catch (e) { log.debug(e.title, e.message) }
        }

        return {
            pageInit: pageInit,
            // fieldChanged: fieldChanged,
            // postSourcing: postSourcing,
            // sublistChanged: sublistChanged,
            // lineInit: lineInit,
            // validateField: validateField,
            // validateLine: validateLine,
            // validateInsert: validateInsert,
            // validateDelete: validateDelete,
            // saveRecord: saveRecord,
            popolate_ineventory_item: popolate_ineventory_item
        };
    });