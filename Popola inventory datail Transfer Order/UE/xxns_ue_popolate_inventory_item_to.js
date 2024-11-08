//create a button with a function from cs script
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    "N/currentRecord",
    "N/log",
    "N/record",
    "N/ui/serverWidget",
    "N/file",
    "N/task",
    "N/runtime",
    "N/ui/message",
], /**
   * @param{currentRecord} currentRecord
   * @param{log} log
   * @param{record} record
   * @param{serverWidget} serverWidget
   * @param{file} file
   * @param{task} task
   * @param{runtime} runtime
   */ (currentRecord, log, record, serverWidget, file, task, runtime, message) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */

        function enableDisableButtons(form, custbodyxxns_inventory_detail_popolato) {
            var custpage_popolate_inventory_item_btn = form.getButton("custpage_popolate_inventory_item");

            if (custbodyxxns_inventory_detail_popolato === true) {
                custpage_popolate_inventory_item_btn.isDisabled = true;
            }
        }

        //funzione che aggiunge i bottoni
        function addButtons(form) {
            form.clientScriptModulePath = "./xxns_cs_popolate_inventory_detail_to.js";
            form.addButton({
                id: "custpage_popolate_inventory_item",
                label: "Popola Inventory Detail",
                functionName: "popolate_ineventory_item()",
            });
            log.debug("Button Added");
        }

        const beforeLoad = (scriptContext) => {
            var rec = scriptContext.newRecord;
            let form = scriptContext.form;
            var custbodyxxns_inventory_detail_popolato = rec.getValue("custbodyxxns_inventory_detail_popolato");
            if (scriptContext.type == scriptContext.UserEventType.VIEW) {
                log.debug("view record");
                addButtons(form);
                enableDisableButtons(form, custbodyxxns_inventory_detail_popolato);
            }
        };

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => { };

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => { };

        return { beforeLoad };
    });