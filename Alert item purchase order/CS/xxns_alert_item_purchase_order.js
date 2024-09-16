/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define(['N/currentRecord', 'N/log', 'N/record', 'N/search'],
    /**
     * @param{currentRecord} currentRecord
     * @param{https} https
     * @param{log} log
     * @param{record} record
     * @param{search} search
     */

    function (currentRecord, log, record, search) {
        /**
        * Function to be executed after page is initialized.
        *
        * @param {Object} scriptContext
        * @param {Record} scriptContext.currentRecord - Current form record
        * @param {string} scriptContext.mode - The mode in which the record is being accessed (create, copy, or edit)
        *
        * @since 2015.2
        */
        function pageInit(scriptContext) { }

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
        function fieldChanged(context) { }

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
        function validateField(context) {
            var currentRecord = context.currentRecord;
            var fieldName = context.fieldId;

            // var subsidiary = currentRecord.getValue({
            //     name: "subsidiary"
            // });
            // log.debug("subsidiary", subsidiary);

            if (fieldName === 'entity') {
                var vendor = currentRecord.getValue({
                    fieldId: 'entity'
                });

                var vendorSearchObj = search.create({
                    type: "vendor",
                    filters: [
                        ["internalid", "anyof", vendor],
                        'AND',
                        ["country", "anyof", "IT"]
                    ],
                    columns: [
                        "custentity_xxns_classificazionevendor"
                    ]
                });

                var vendorSearchResult = vendorSearchObj.run().getRange({
                    start: 0,
                    end: 1
                });

                if (vendorSearchResult.length > 0) {
                    var classification = vendorSearchResult[0].getValue({
                        name: "custentity_xxns_classificazionevendor"
                    });
                    log.debug("classification", classification);
                }

                if (classification === '') {
                    alert('Vai in anagrafica del vendor e classificalo');
                    return false;
                }
                else if (classification === '1') {
                    alert('Il vendor inserito non è qualificato');
                    return false;
                }
            }
            return true;
        }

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
        function validateLine(scriptContext) {
            var currentRecord = scriptContext.currentRecord;
            var sublistName = scriptContext.sublistId;

            if (sublistName == 'item') {
                var vendor = currentRecord.getValue({
                    fieldId: 'entity'
                });
                // log.debug("vendor", vendor);
                var item = currentRecord.getCurrentSublistValue({
                    sublistId: 'item',
                    fieldId: 'item',
                    ignoreFieldChange: true
                });
                // log.debug("item", item);
                var itemSearchObj = search.create({
                    type: "item",
                    filters: [
                        ["internalid", "anyof", item],
                        "AND",
                        ["vendor.internalid", "anyof", vendor]
                    ],
                    columns: []
                });
                var searchResultCount = itemSearchObj.runPaged().count;
                log.debug("itemSearchObj result count", searchResultCount);

                var vendorSearchObj = search.create({
                    type: "vendor",
                    filters: [
                        ["internalid", "anyof", vendor],
                        'AND',
                        ["country", "anyof", "IT"]
                    ],
                    columns: [
                        "custentity_xxns_classificazionevendor"
                    ]
                });
                var vendorSearchResult = vendorSearchObj.run().getRange({
                    start: 0,
                    end: 1
                });

                if (vendorSearchResult.length > 0) {
                    var classification = vendorSearchResult[0].getValue({
                        name: "custentity_xxns_classificazionevendor"
                    });
                    log.debug("classification", classification);
                }

                if (searchResultCount === 0 && classification === '2') {
                    alert('L\'articolo inserito non è associato al fornitore inserito nell\'ordine');
                }
            }
            return true;
        }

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
        function saveRecord(scriptContext) {
            var currentRecord = scriptContext.currentRecord;

            var vendor = currentRecord.getValue({
                fieldId: 'entity'
            });

            var vendorSearchObj = search.create({
                type: "vendor",
                filters: [
                    ["internalid", "anyof", vendor],
                    'AND',
                    ["country", "anyof", "IT"]
                ],
                columns: [
                    "custentity_xxns_classificazionevendor"
                ]
            });

            var vendorSearchResult = vendorSearchObj.run().getRange({
                start: 0,
                end: 1
            });

            if (vendorSearchResult.length > 0) {
                var classification = vendorSearchResult[0].getValue({
                    name: "custentity_xxns_classificazionevendor"
                });
                log.debug("classification", classification);
            }

            if (classification === '') {
                alert('Vai in anagrafica del vendor e classificalo');
                return false;
            } else if (classification === '1') {
                alert('Il vendor inserito non è qualificato');
                return false;
            }
            return true;
        }

        return {
            // pageInit: pageInit,
            // fieldChanged: fieldChanged
            // postSourcing: postSourcing,
            // sublistChanged: sublistChanged,
            // lineInit: lineInit,
            validateField: validateField,
            validateLine: validateLine,
            // validateInsert: validateInsert,
            // validateDelete: validateDelete,
            saveRecord: saveRecord
        };
    });
